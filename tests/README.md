# 测试

这里验证业务规则、旧存档兼容与浏览器中的实际操作。所有命令从仓库根目录运行，首次使用先执行 `npm ci`。

| 命令 | 检查内容 |
| --- | --- |
| `npm test` | 在 Node.js 中检查[业务规则](core.test.ts)、[本地存储](storage.test.ts)和[文档链接](docs.test.ts) |
| `npx playwright install chromium` | 本机缺少测试浏览器时安装 |
| `npm run test:ui` | 重新构建后运行 [browser.mjs](browser.mjs)，用 1390px、390px 两种视口打开离线文件 |
| `SHOTS=1 npm run test:ui` | 固定示例周，将截图写到 docs 目录。只在需要刷新截图时使用 |

浏览器流程包含草稿刷新、创建项目、发布预览、师生反馈、隐私收紧、Markdown 导出和管理操作。每个视口使用独立的临时浏览器上下文。[platform.mjs](platform.mjs) 另启三端服务与临时 SQLite 库，测试管理员发号、硕博邀请、发布与批阅、角色隔离、重置密码、撤回权限、图谱与个人资料。

[ai.test.ts](ai.test.ts) 覆盖材料授权、关键词召回、长文本取样、配置与计费。[ai-browser.mjs](ai-browser.mjs) 随 `npm run test:ui` 启动临时网关，使用模拟模型响应验证云端确认、原文跳转和编辑器采纳，退出后删除临时账本。无需模型或密钥。文档中的 AI 结果来自单独运行的本机模型，截图命令不会向任何模型发请求。

新增纯业务规则时优先加单元测试。跨页面操作在浏览器中验证时，优先依据按钮文字、标签或可访问名称定位。更新截图后参阅[文档工具](../scripts/README.md)。

文档测试从根 README 出发，沿相对链接检查源码、截图及各层说明。新建功能目录时，请写明该模块的用途和操作入口，再从上级 README 链接到它。移动文件后运行 `npm test` 可以定位失效链接。

[返回项目首页](../README.md)
