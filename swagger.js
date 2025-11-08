const axios = require('axios');
const fs = require('fs')

axios.get('http://101.132.34.205:8086/swagger/%E5%88%86%E9%85%8D%E8%B5%84%E6%BA%90_AccessObjs/swagger.json').then(res => {
    const { paths,components } = res.data
    const IHttpApi = []
    const Interface = []
    // 处理参数泛型
    Object.keys(components.schemas).forEach(key=>{
        const value = components.schemas[key]
        let InterfaceDetail = []
        Object.keys(value.properties).forEach(e=>{
            const obj = value.properties[e]
            if(obj.description){
                InterfaceDetail.push(
                `
                /**
                 * ${obj.description||'没有添加描述'}
                 */
                ${e}?: ${obj.type};`
                )
            }else{
                InterfaceDetail.push(
                `
                ${e}${obj.nullable?'?':''}: ${obj.type};`
                )
            }
        })
        Interface.push(
            `
            /**
             * ${value.description||'没有添加描述'}
             */
            interface ${key} {
                ${InterfaceDetail.join('\n')}
            }`
        )
    })
    // 处理接口
    Object.keys(paths).forEach(key => {
        const value = paths[key]
        // 处理URL 
        const url = key.substring(1).replace(/-/g, '__').replace(/\//g, '$').substring(4)
        // 收集post方法 和get方法
        if(value.post){
            const schema = value.post.requestBody.content['application/json'].schema.$ref.split('/').pop()
            console.log(value.post.requestBody.content['application/json'].schema)
            const response = value.post.responses[200].content['application/json'].schema.$ref.split('/').pop()
            IHttpApi.push(
                `
                /**
                 * ${value.post.summary}
                 */
                ${url}(body: ${schema}, query?: object, header?: object): Promise<${response}>;`
            )
        } else if (value.get) {
            IHttpApi.push(
                `
                /**
                 * ${value.get.summary}
                 */
                get$${url}(query?: object | string, header?: object): Promise<IHttpResponse>;`
            )
        }
    })
    const code = `
declare namespace IService {

    type ISuccessCallback = (data : any, msg : string) => void;${Interface.join('\n')}

    interface IHttpApi {
        ${IHttpApi.join('\n')}
    }
}`
    fs.writeFileSync('./types/api.service.d.ts', code)
})
