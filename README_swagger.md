# Swagger API 接口获取与类型定义生成

该项目提供了一个自动化工具，使用 Swagger 文档生成 TypeScript 接口定义文件。通过获取 Swagger JSON 格式的 API 接口文档，自动解析并生成对应的请求参数和响应类型。

## 项目结构

- `swagger.js`: 核心代码，负责从 Swagger 获取接口文档数据并生成 TypeScript 类型定义。
- `types/api.service.d.ts`: 生成的接口定义文件。

## 功能

1. 从指定的 Swagger URL 获取接口文档。
2. 解析接口参数和响应类型。
3. 自动生成 TypeScript 接口定义文件。
4. 输出 `api.service.d.ts` 文件，包含接口的请求和响应类型。

## 安装

1. 克隆项目：
   ```bash
   git clone <repository-url>
   cd <project-directory>
   ```

2. 安装依赖：
   ```bash
   npm install
   ```

3. 安装 `axios` 和其他依赖：
   ```bash
   npm install axios
   ```

## 使用

1. 在 `swagger.js` 文件中，设置正确的 Swagger JSON URL（目前 URL 为 `http://101.132.34.205:8086/swagger/%E5%88%86%E9%85%8D%E8%B5%84%E6%BA%90_AccessObjs/swagger.json`）。

2. 运行脚本：
   ```bash
   node swagger.js
   ```

3. 脚本执行完成后，`types/api.service.d.ts` 文件将会被生成在项目根目录中。该文件包含所有 API 请求体的类型定义和接口方法。

## License

MIT License
