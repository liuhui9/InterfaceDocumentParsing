const fs = require('node:fs/promises');
const path = require('node:path');
const { parseArgs } = require('node:util');

const DEFAULT_URL = 'http://127.0.0.1:4523/export/openapi/3?version=3.0';
const mediaTypes = ['application/json', 'multipart/form-data', 'application/x-www-form-urlencoded'];
const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const own = (obj, key) => isObject(obj) && Object.hasOwn(obj, key) ? obj[key] : undefined;
const comment = value => String(value ?? '没有添加描述').replace(/\*\//g, '* /').replace(/[\r\n\u2028\u2029]+/g, ' ');
const quote = value => JSON.stringify(value);
const snippetLiteral = value => value.replace(/[\\$}]/g, '\\$&');

function resolveLocal(document, value, seen = new Set()) {
    if (!isObject(value) || typeof value.$ref !== 'string') return value;
    const ref = value.$ref;
    if (!ref.startsWith('#/') || seen.has(ref)) return undefined;
    const parts = ref.slice(2).split('/').map(part => part.replace(/~1/g, '/').replace(/~0/g, '~'));
    let target = document;
    for (const part of parts) target = own(target, part);
    return resolveLocal(document, target, new Set([...seen, ref]));
}

function schemaType(document, value, depth = 0) {
    if (depth >= 12) return 'unknown';
    const schema = resolveLocal(document, value);
    if (!isObject(schema)) return 'unknown';
    let type;
    if (Array.isArray(schema.enum) && schema.enum.length && schema.enum.every(
        v => v === null || ['string', 'number', 'boolean'].includes(typeof v)
    )) {
        type = schema.enum.map(quote).join(' | ');
    } else if (schema.type === 'array') {
        type = `Array<${schemaType(document, schema.items, depth + 1)}>`;
    } else if (schema.type === 'integer' || schema.type === 'number') {
        type = 'number';
    } else if (schema.type === 'string' || schema.type === 'boolean') {
        type = schema.type;
    } else if (schema.type === 'object' || isObject(schema.properties)) {
        type = isObject(schema.properties) ? `{ ${fields(document, schema, depth + 1).join(' ')} }` : 'Record<string, unknown>';
    } else {
        type = 'unknown';
    }
    return schema.nullable && type !== 'unknown' ? `${type} | null` : type;
}

function fields(document, schema, depth = 0) {
    const required = new Set(Array.isArray(schema.required) ? schema.required : []);
    return Object.entries(schema.properties ?? {}).map(([key, value]) => {
        const description = resolveLocal(document, value)?.description;
        const doc = description ? `/** ${comment(description)} */ ` : '';
        return `${doc}${quote(key)}${required.has(key) ? '' : '?'}: ${schemaType(document, value, depth)};`;
    });
}

function routeName(route) {
    const name = route.replace(/^\//, '').replace(/-/g, '__').replace(/\//g, '$')
        .replace(/[^A-Za-z0-9_$]/g, '_') || 'root';
    return /^[0-9]/.test(name) ? '_' + name : name;
}

function requestSchema(document, operation) {
    const body = resolveLocal(document, operation.requestBody);
    const content = body?.content;
    if (!isObject(content)) return undefined;
    const selected = mediaTypes.find(type => isObject(own(content, type)));
    return selected ? resolveLocal(document, content[selected].schema) : undefined;
}

function snippetValue(document, schema, index) {
    const value = resolveLocal(document, schema);
    if (value?.type === 'string') return `'${'$'}{${index}:}'`;
    if (value?.type === 'integer' || value?.type === 'number') return `${'$'}{${index}:0}`;
    if (value?.type === 'boolean') return `${'$'}{${index}:false}`;
    if (value?.type === 'array') return `${'$'}{${index}:[]}`;
    return `${'$'}{${index}:undefined}`;
}

function snippetBody(document, name, schema, method) {
    let body = '{}';
    if (method === 'post' && isObject(schema?.properties)) {
        const entries = Object.entries(schema.properties);
        body = `{ ${entries.map(([key, value], i) => `${snippetLiteral(quote(key))}: ${snippetValue(document, value, i + 1)}`).join(', ')} }`;
    } else if (method === 'post' && schema && schema.type !== 'object') {
        body = snippetValue(document, schema, 1);
    }
    return [
        `api.service.${snippetLiteral(name)}(${body}).then(res => {`,
        '\tres.success(data => {',
        '\t\tconsole.log(data)',
        '\t})',
        '}).catch(err => {',
        '\tconsole.log(err)',
        '})'
    ];
}

function generate(document) {
    if (!isObject(document) || !isObject(document.paths)) throw new Error('需要包含 paths 对象的 OpenAPI JSON 文档');
    const methods = [];
    const interfaces = [];
    const snippets = Object.create(null);
    for (const [route, item] of Object.entries(document.paths)) {
        const name = routeName(route);
        for (const method of ['post', 'get']) {
            const operation = own(item, method);
            if (!isObject(operation)) continue;
            const serviceName = method === 'get' ? 'get$' + name : name;
            if (Object.hasOwn(snippets, serviceName)) throw new Error(`接口方法名冲突：${serviceName}`);
            const schema = method === 'post' ? requestSchema(document, operation) : undefined;
            if (method === 'post') {
                const typeName = name + 'Req';
                if (isObject(schema?.properties)) {
                    interfaces.push(`    interface ${typeName} {\n${fields(document, schema).map(field => '        ' + field).join('\n')}\n    }`);
                } else {
                    const type = schema ? schemaType(document, schema) : 'Record<string, unknown>';
                    interfaces.push(`    type ${typeName} = ${type};`);
                }
                methods.push(`        /** ${comment(operation.summary)} */\n        ${serviceName}(body: ${typeName}, query?: object, header?: object): Promise<IHttpResponse>;`);
            } else {
                methods.push(`        /** ${comment(operation.summary)} */\n        ${serviceName}(query?: object | string, header?: object): Promise<IHttpResponse>;`);
            }
            snippets[serviceName] = {
                scope: 'javascript,typescript,typescriptreact',
                prefix: serviceName,
                body: snippetBody(document, serviceName, schema, method),
                description: String(operation.summary ?? '')
            };
        }
    }
    const types = `declare namespace IService {
    type ISuccessCallback = (data: any, msg: string) => void;
${interfaces.join('\n\n')}

    interface IHttpResponse {
        code: number;
        data: any;
        message: string;
        success(callback: ISuccessCallback): Promise<void>;
    }
    interface IHttpApi {
${methods.join('\n')}
    }
}\n`;
    return { types, snippets };
}

async function main(args = process.argv.slice(2)) {
    const { values } = parseArgs({
        args, options: { file: { type: 'string' }, url: { type: 'string' }, help: { type: 'boolean', short: 'h' } }
    });
    if (values.help) {
        console.log('用法：node apifox.js [--file openapi.json | --url http://127.0.0.1:4523/export/openapi/3?version=3.0]');
        return;
    }
    if (values.file && values.url) throw new Error('--file 与 --url 不能同时使用');
    let document;
    if (values.file) {
        document = JSON.parse((await fs.readFile(values.file, 'utf8')).replace(/^\uFEFF/, ''));
    } else {
        const url = new URL(values.url ?? DEFAULT_URL);
        if (!['http:', 'https:'].includes(url.protocol)) throw new Error('仅支持 HTTP(S) 接口文档地址');
        const response = await fetch(url, { signal: AbortSignal.timeout(15000) });
        if (!response.ok) throw new Error(`文档请求失败 (HTTP ${response.status})`);
        document = await response.json();
    }
    const output = generate(document);
    const outputFiles = [
        [path.join('types', 'api.service.d.ts'), output.types],
        [path.join('.vscode', 'api.code-snippets'), JSON.stringify(output.snippets, null, 2) + '\n']
    ];
    for (const [file, content] of outputFiles) {
        await fs.mkdir(path.dirname(file), { recursive: true });
        await fs.writeFile(file, content, 'utf8');
    }
    console.log(`生成 ${Object.keys(output.snippets).length} 个接口：types/api.service.d.ts、.vscode/api.code-snippets`);
}

module.exports = { generate, main };
if (require.main === module) {
    main().catch(error => {
        console.error(error.message);
        process.exitCode = 1;
    });
}
