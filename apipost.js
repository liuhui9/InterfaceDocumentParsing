import * as fs from 'fs'
import * as https from 'https'
import { fileURLToPath } from 'url';
import path from 'path'

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const axios = {
    get(url) {
        return new Promise((resolve, reject) => {
            const uri = new URL(url);
            const options = {
                hostname: uri.hostname,
                port: 443,
                path: uri.pathname + uri.search,
                method: 'GET'
            };
            const req = https.request(options, (res) => {
                let data = '';

                res.on('data', (chunk) => {
                    data += chunk;
                });

                res.on('end', () => {
                    // console.log('Response:', data);
                    resolve({
                        data: JSON.parse(data)
                    });
                });
            });
            req.on('error', (error) => {
                console.error('Error:', error);
                reject(error)
            });
            req.end();
        })
    },
    post(url, data) {
        return new Promise((resolve, reject) => {
            const uri = new URL(url);
            const postData = JSON.stringify(data);
            const options = {
                hostname: uri.hostname,
                port: 443,
                path: uri.pathname,
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Content-Length': Buffer.byteLength(postData)
                }
            };

            const req = https.request(options, (res) => {
                let data = '';

                res.on('data', (chunk) => {
                    data += chunk;
                });

                res.on('end', () => {
                    // console.log('Response:', data);
                    resolve({
                        data: JSON.parse(data)
                    });
                });
            });

            req.on('error', (error) => {
                console.error('Error:', error);
                reject(error)
            });

            req.write(postData);
            req.end();
        })

    }
}



// ################################################### 接口自动生成核心代码

const issue_id = '3fa3047648e0000'
const url = `https://doc.apipost.net/doc/preview?issue_id=${issue_id}`
console.log(url)
axios.get(url).then(res => {
    const { data } = res.data
    const target_ids = data.list.filter(ele => ele.target_type == 'api' && ele.url && ele.method == 'POST').map(ele => ele.target_id)
    axios.post('https://doc.apipost.net/doc/details', { issue_id, target_ids }).then(res => {
        const { list } = res.data.data

        // 请求Body类型
        const bodyType = []

        // 接口列表
        const apiList = list.map(ele => {
            const arr = ele.url.split('/').filter(path => path)

            // 请求类型
            const bodyClassName = `${ele.method}${ele.url.replaceAll('/', '_')}`
            const { parameter, raw_parameter } = ele.request.body
            bodyType.push(`
                interface ${bodyClassName}{
                    ${(parameter.length ? parameter : raw_parameter).map(p => `${p.key} : ${['String', 'Object', 'Number'].includes(p.field_type) ? p.field_type.toLocaleLowerCase() : 'any'};`).join('\n')}
                }`)
            // 接口方法
            return `
				/**
				 * ${ele.name}
				 */
				${arr.join('$')}(body : ${bodyClassName}, config ?: IHttpRequestConfig) : Promise<IHttpResponse>;`
        })

        fs.writeFileSync(`${__dirname}/types/api.service.d.ts`, `
            declare namespace IService {
            
                interface IHttpRequestConfig {
                    /**
                    * 接口请求loading
                    * @param {Boolean} ref值 loading = ref(false)
                    * @param {Function} 函数调用 loading(fetching: boolean)
                    */
                    loading? : (fetching : boolean) => void;
            
                    [propName : string] : any;
                }
            
                interface IHttpRequestBody {
                    /**
                     * 登录Token
                     */
                    access_token: string;
            
                    [propName: string]: any;
                }
            
                type ISuccessCallback = (data : any, msg : string) => void;
                interface IHttpResponse {
                    status: string;
                    code : number;
                    message : string;
                    data : any;
                    /**
                     * 成功调用函数
                     * @param callback 成功调用函数 callback(data, msg)
                     */
                    success(callback: ISuccessCallback): void;
                }

                ${bodyType.join('\n')}
            
                interface IHttpApi {
                    ${apiList.join('')}
                }
            }
                        `);
    })
})