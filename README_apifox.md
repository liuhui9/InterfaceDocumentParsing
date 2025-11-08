# Apifox 接口文档解析工具

该项目使用 Node.js 和 Axios 来获取 Apifox 接口文档，并根据接口文档自动生成 TypeScript 接口定义和 VSCode 代码片段。它能帮助开发者快速获取 Apifox 接口文档的数据并生成可供调用的代码片段，提升开发效率。

## 运行环境

-   Node.js >= 14.x
-   必须安装 `axios` 和 `fs` 模块

## 安装与使用

### 1. 克隆项目

首先，克隆该项目到本地：

```bash
git clone <项目地址>
cd <项目目录>
```

### 2. 安装依赖

使用 npm 安装依赖：

```bash
npm install
```

### 3. 配置接口文档 URL

在 `apifox.js` 文件中，修改 `url` 变量为你自己 Apifox 接口文档的地址：

```javascript
const url = "http://127.0.0.1:4523/export/openapi/3?version=3.0";
```

### 4. 运行脚本

运行 `apifox.js` 文件来生成 TypeScript 接口定义和 VSCode 代码片段：

```bash
node apifox.js
```

该脚本会从 Apifox 接口文档获取接口信息并生成以下两个文件：

-   `types/api.service.d.ts` - TypeScript 接口定义
-   `.vscode/api.code-snippets` - VSCode 代码片段文件

### 5. 导入代码片段到 VSCode

生成的 `.vscode/api.code-snippets` 文件是可以直接在 VSCode 中使用的代码片段，导入到你的工作区即可。

### 6. 文件结构

-   `apifox.js`：Node.js 脚本，负责从 Apifox 获取接口文档并生成接口代码
-   `types/api.service.d.ts`：自动生成的 TypeScript 接口定义文件
-   `.vscode/api.code-snippets`：自动生成的 VSCode 代码片段文件

## 脚本说明

-   脚本会根据 Apifox 文档中的 `POST` 和 `GET` 请求生成对应的接口函数。
-   对于 `POST` 请求，如果存在请求体 (`requestBody`)，会自动根据请求体生成对应的 TypeScript 接口。
-   对于 `GET` 请求，生成相应的函数，支持添加查询参数。
-   为了便于开发者在 VSCode 中使用，生成了相应的代码片段，方便快捷调用接口。

## 示例输出

### TypeScript 接口定义

```typescript
declare namespace IService {
    interface IHttpResponse {
        code: number;
        data: any;
        message: string;
        success(callback: ISuccessCallback): Promise<void>;
    }

    interface IHttpApi {
        post$exampleRequest(body: {
            param1: string;
            param2: string;
        }): Promise<IHttpResponse>;
        get$exampleQuery(query?: object | string): Promise<IHttpResponse>;
    }
}
```

### VSCode 代码片段

```json
{
    "exampleRequest": {
        "scope": "javascript,typescript,typescriptreact",
        "prefix": "exampleRequest",
        "body": [
            "api.service.exampleRequest({ param1: '$1', param2: '$2' }).then(res => {",
            "  res.success(data => {",
            "    console.log(data);",
            "  });",
            "}).catch(err => {",
            "  console.log(err);",
            "});"
        ],
        "description": "接口请求示例"
    },
    "exampleQuery": {
        "scope": "javascript,typescript,typescriptreact",
        "prefix": "exampleQuery",
        "body": [
            "api.service.exampleQuery({}).then(res => {",
            "  res.success(data => {",
            "    console.log(data);",
            "  });",
            "}).catch(err => {",
            "  console.log(err);",
            "});"
        ],
        "description": "查询接口示例"
    }
}
```

## 注意事项

-   确保 Apifox 接口文档的 URL 可以访问并且返回有效的数据。
-   生成的 TypeScript 接口和代码片段是根据 Apifox 接口文档中的结构动态生成的。
-   如果 Apifox 文档的格式发生变化，需要根据实际情况调整脚本中的解析逻辑。

## 贡献

如果你有更好的建议或修改，欢迎提 PR！

## License

MIT
