# Apifox 接口文档解析工具

从 OpenAPI 3 JSON 文档生成项目的 TypeScript 接口定义和 VS Code 代码片段。只读取文档，不执行生成的请求代码。

## 使用

需要 Node.js 18+。不改动源码就可以选择输入：

```sh
# 离线读取 Apifox 导出的 OpenAPI JSON
node apifox.js --file ./openapi.json

# 从自己的文档地址读取
node apifox.js --url 'http://127.0.0.1:4523/export/openapi/3?version=3.0'

# 不传参数时，保持原有本地 Apifox 地址
node apifox.js
```

在当前工作目录生成 `types/api.service.d.ts` 和 `.vscode/api.code-snippets`，不存在的目录会自动创建；已有同名文件会被覆盖，请先备份手工修改。无效 JSON、HTTP 错误与接口命名冲突会退出失败，不生成输出。

## 解析范围

- 支持 GET 与 POST；同一路径同时存在两种请求时各自生成。POST 方法名沿用旧规则，GET 方法名前缀为 `get$`，代码片段与声明一致。
- POST 请求体优先读取 `application/json`，随后是 `multipart/form-data` 和 `application/x-www-form-urlencoded`。按 schema.required 标记字段可选性；支持嵌套对象、数组、基础类型（integer 转 number）、枚举与 nullable。
- 支持文档内部 `$ref`；外部引用、循环引用和不支持的复杂 schema 退化为 unknown。未处理 PUT/PATCH/DELETE、响应泛型、参数自动建模和 OpenAPI 完整组合语义（allOf/oneOf 等）。
- 路径中的连字符转为双下划线，斜杠转为 `$`，其他非标识符字符转为下划线；若生成同名方法，提示冲突而不是覆盖。
- 代码片段使用 JSON 序列化而不是拼接 JSON 文本，支持多行描述、特殊字段名和 VS Code 占位符。

```sh
npm test
```

测试仅使用本地模拟文档及本地 HTTP 服务，无需连接真实 Apifox。
