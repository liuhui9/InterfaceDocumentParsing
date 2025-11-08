# API 自动化接口文档生成

该项目提供了一个基于 Node.js 的自动化工具，用于生成与 API 文档相关的 TypeScript 接口定义。通过解析 ApiPost 的文档，自动生成请求体类型和 API 接口方法。

## 项目结构

-   \`apipost.js\`: 核心代码，负责从 ApiPost 获取接口文档数据并生成 TypeScript 类型定义。
-   \`types/api.service.d.ts\`: 生成的接口定义文件。

## 功能

1. 从 ApiPost 文档获取接口列表。
2. 过滤出 POST 请求的接口。
3. 根据每个接口的请求体生成对应的 TypeScript 类型。
4. 自动生成接口方法的 TypeScript 定义。
5. 输出 \`api.service.d.ts\` 文件，包含接口请求和响应类型定义。

## 安装

1. 克隆项目：
   \`\`\`bash
   git clone <repository-url>
   cd <project-directory>
   \`\`\`

2. 安装依赖：
   \`\`\`bash
   npm install
   \`\`\`

3. 安装 \`axios\` 和其他依赖：
   \`\`\`bash
   npm install axios
   \`\`\`

## 使用

1. 在 \`apipost.js\` 文件中，设置 \`issue_id\` 为你在 ApiPost 中的文档 ID.
2. 运行脚本：
   \`\`\`bash
   node apipost.js
   \`\`\`

3. 脚本执行完成后，\`types/api.service.d.ts\` 文件将会被生成在项目根目录中。该文件包含所有 API 请求体的类型定义和接口方法。

## License

MIT License
`);
