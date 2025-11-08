const axios = require('axios');
const fs = require('fs')

const url = 'http://127.0.0.1:4523/export/openapi/3?version=3.0'

axios.get(url).then(res=>{
    const { paths } = res.data

    const IHttpApi = []
    const Interface = []

    const codeSnippets = []


    Object.keys(paths).forEach((key) => {
        const value = paths[key]
        // 处理service
        if(value.post){
            let faceObj = value.post.requestBody?.content['multipart/form-data'].schema.properties
            let InterfaceDetail = []
            if(faceObj){
                Object.keys(faceObj).forEach((k) => {
                    const v = faceObj[k]
                    InterfaceDetail.push(`
        /**
         * ${v.description||'没有添加描述'}
         */
        ${k}?: ${v.type=='array'?`Array<${v.items.type}>`:v.type};
                    `)
                })
            }
            let urlFace = key.substring(1).replace(/-/g, '__').replace(/\//g, '$') + 'Req'
            let url = key.substring(1).replace(/-/g, '__').replace(/\//g, '$')
            // 处理泛型
            Interface.push(`
    interface ${urlFace} {
                    ${InterfaceDetail.join('\n')}
    }
                `)
            // 处理接口
            IHttpApi.push(`
        /**
         * ${value.post.summary}
         */
        ${url}(body: ${urlFace}, query?: object, header?: object): Promise<IHttpResponse>;
            `)
        }else if(value.get){
            let url = key.substring(1).replace(/-/g, '__').replace(/\//g, '$')
            IHttpApi.push(`
        /**
         * ${value.get.summary}
         */
        get$${url}(query?: object | string, header?: object): Promise<IHttpResponse>;
            `)
        }

        // 写入vscode项目工作区接口代码片段
        let url = key.substring(1).replace(/-/g, '__').replace(/\//g, '$')
        // let urlFace = key.substring(1).replace(/-/g, '__').replace(/\//g, '$') + 'Req'
        let faceObj = value.post?.requestBody?.content['multipart/form-data'].schema.properties
        if(faceObj){    // 有参数
            let obj = []
            Object.keys(faceObj).forEach((k,i)=>{
                let val = faceObj[k].type=='string'?(`'$${i+1}'`):(faceObj[k].type=='number'?`$${i+1}`:`[$${i+1}]`)
                obj.push(`${k}: ${val}`)
            })
            codeSnippets.push(`
    "${url}":{
        "scope": "javascript,typescript,typescriptreact",
        "prefix": "${url}",
        "body": [
            "api.service.${url.replace(/\$/g,"\\\\$")}({${obj.join()}}).then(res=>{",
            "\\tres.success(data=>{",
            "\\t\\tconsole.log(data)",
            "\\t})",
            "}).catch(err=>{",
            "\\tconsole.log(err)",
            "})"
        ],
        "description": "${value.post?value.post.summary:value.get.summary?.replace(/\r\n/g, " ").replace(/<br>/g, " ")}"
    },
            `)
        }else{          // 没有参数
            codeSnippets.push(`
    "${url}":{
        "scope": "javascript,typescript,typescriptreact",
        "prefix": "${url}",
        "body": [
            "api.service.${url.replace(/\$/g,"\\\\$")}({}).then(res=>{",
            "\\tres.success(data=>{",
            "\\t\\tconsole.log(data)",
            "\\t})",
            "}).catch(err=>{",
            "\\tconsole.log(err)",
            "})"
        ],
        "description": "${value.post?value.post.summary:value.get.summary?.replace(/\r\n/g, " ").replace(/<br>/g, " ")}"
    },
            `)
        }
    })
    const code = `
declare namespace IService {

    type ISuccessCallback = (data : any, msg : string) => void;
${Interface.join('\n')}
    interface IHttpResponse {
        code: number;
        data: any;
        message: string;
        /**
         * 成功调用函数
         * @param callback 成功调用函数 callback(data, msg)
         */
        success(callback: ISuccessCallback): Promise<void>;
    }
    
    interface IHttpApi {
        ${IHttpApi.join('\n')}
    }
}`

    const snippets = `
{
${codeSnippets.join('\n')}
}`

    fs.writeFileSync('./types/api.service.d.ts', code)
    fs.writeFileSync('./.vscode/api.code-snippets', snippets)
})