const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs/promises');
const path = require('node:path');
const { tmpdir } = require('node:os');
const { spawn } = require('node:child_process');
const http = require('node:http');
const { generate } = require('../apifox');
const script = path.resolve(__dirname,'../apifox.js');

const schema = {type:'object', required:['title'],properties:{
    title:{type:'string'}, 'count-value':{type:'integer'}, bool:{type:'boolean'},
    list:{type:'array',items:{type:'number'}}, nested:{type:'object',required:['id'],properties:{id:{type:'string'}}}
}};
const post = media => ({summary:'文字 "引号"\n下一行 */',requestBody:{content:{[media]:{schema}}}});
const doc = {openapi:'3.0.3',paths:{
    '/items-list': {post:post('application/json'),get:{summary:'查询列表'}},
    '/upload/file': {post:post('multipart/form-data')},
    '/form': {post:post('application/x-www-form-urlencoded')},
    '/empty': {post:{summary:'没有请求体'}},
    '/detail/{id}': {get:{}}
}};

test('JSON, multipart and urlencoded, same-path methods, required and valid snippet JSON', () => {
    const output=generate(doc);
    assert.match(output.types, /interface items__listReq/);
    assert.match(output.types, /"title": string;/);
    assert.match(output.types, /"count-value"\?: number;/);
    assert.match(output.types, /"list"\?: Array<number>;/);
    assert.match(output.types, /"nested"\?: \{ "id": string; \};/);
    assert.match(output.types, /get\$items__list\(query/);
    assert.match(output.types, /type emptyReq = Record<string, unknown>/);
    assert.match(output.types, /type|interface upload\$fileReq/);
    assert.equal(Object.keys(output.snippets).length,6);
    const json=JSON.parse(JSON.stringify(output.snippets));
    assert.equal(json.items__list.description,post('application/json').summary);
    assert.match(json['get$items__list'].body[0],/api\.service\.get\\\$items__list/);
    assert.match(json.items__list.body[0],/"title": '\$\{1:\}'/);
    assert.match(json['upload$file'].body[0],/upload\\\$file/);
    assert.ok(json['get$detail$_id_']);
});

test('local refs resolve; cycles and unsupported schema remain safe', () => {
    const refDoc={paths:{'/create':{post:{requestBody:{$ref:'#/components/requestBodies/Body'}}}},components:{
        requestBodies:{Body:{content:{'application/json':{schema:{$ref:'#/components/schemas/Item'}}}}},
        schemas:{Item:{type:'object',properties:{next:{$ref:'#/components/schemas/Item'},external:{$ref:'other.json#/X'}}}}
    }};
    const out=generate(refDoc);
    assert.match(out.types, /"external"\?: unknown/);
    assert.ok(out.types.length<10000);
});

test('invalid document or colliding service identifiers are rejected', () => {
    assert.throws(()=>generate({}),/paths/);
    assert.throws(()=>generate({paths:{'/a-b':{post:{}},'/a__b':{post:{}}}}),/冲突/);
});

async function temp(t) {
    const folder=await fs.mkdtemp(path.join(tmpdir(),'apifox-'));
    t.after(()=>fs.rm(folder,{recursive:true,force:true}));
    return folder;
}
function cli(cwd,...args) {
    return new Promise((resolve,reject)=>{
        const child=spawn(process.execPath,[script,...args],{cwd});
        let stdout='',stderr='';
        child.stdout.on('data',x=>stdout+=x);
        child.stderr.on('data',x=>stderr+=x);
        child.on('error',reject);
        child.on('close',code=>resolve({code,stdout,stderr}));
    });
}

test('offline CLI creates both valid outputs in a new project folder', async t => {
    const cwd=await temp(t);
    await fs.writeFile(path.join(cwd,'openapi.json'),JSON.stringify(doc));
    const run=await cli(cwd,'--file','openapi.json');
    assert.equal(run.code,0,run.stderr);
    assert.equal(JSON.parse(await fs.readFile(path.join(cwd,'.vscode/api.code-snippets'),'utf8'))['get$items__list'].prefix,'get$items__list');
    assert.match(await fs.readFile(path.join(cwd,'types/api.service.d.ts'),'utf8'),/declare namespace IService/);
});

test('HTTP success and HTTP 503 failure preserve existing output', async t => {
    const cwd=await temp(t);
    const server=http.createServer((req,res)=>{
        res.setHeader('Content-Type','application/json');
        if(req.url==='/failed'){res.statusCode=503;res.end('{}');return;}
        res.end(JSON.stringify(doc));
    });
    await new Promise(r=>server.listen(0,'127.0.0.1',r));
    t.after(()=>new Promise(r=>server.close(r)));
    const base='http://127.0.0.1:'+server.address().port;
    const first=await cli(cwd,'--url',base+'/api');
    assert.equal(first.code,0,first.stderr);
    const output=path.join(cwd,'types/api.service.d.ts');
    const before=await fs.readFile(output,'utf8');
    const bad=await cli(cwd,'--url',base+'/failed');
    assert.equal(bad.code,1);assert.match(bad.stderr,/503/);
    assert.equal(await fs.readFile(output,'utf8'),before);
});

test('malformed offline JSON and conflicting CLI options do not overwrite',async t=>{
    const cwd=await temp(t);
    await fs.mkdir(path.join(cwd,'types'));
    const file=path.join(cwd,'types/api.service.d.ts');
    await fs.writeFile(file,'keep me');
    await fs.writeFile(path.join(cwd,'bad.json'),'{bad');
    assert.equal((await cli(cwd,'--file','bad.json')).code,1);
    assert.equal((await cli(cwd,'--file','bad.json','--url','https://example.invalid')).code,1);
    assert.equal(await fs.readFile(file,'utf8'),'keep me');
});
