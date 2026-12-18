# 实验室管理

**功能**　多人版登录 8082 端口，通过 [Accounts.vue](Accounts.vue) 创建硕士、博士或教师账号，修改导师或重置密码。账号密码只在生成时显示。以下为离线演示说明。

**怎么用**　进入「实验室管理」或打开 `#admin`。搜索学生并选择指导老师，在教师工作台核对名单。进入「模型配置」修改额度或单价，保存后到「AI 用量」查看变化。

## 代码入口

- [Admin.vue](Admin.vue) 通过 `v-model` 接收管理配置，切换三个面板并缓存未提交的表单。
- [MembersPanel.vue](MembersPanel.vue) 处理名册和邀请。身份变更调用 [changeRole](../../domain/members.ts) 清理旧关系。
- [UsagePanel.vue](UsagePanel.vue) 展示成员用量，[ModelPanel.vue](ModelPanel.vue) 编辑配置。[usage.ts](usage.ts) 提供示例输入量、输出量、调用次数和每百万 Token 计价公式。

验证时将学生改为已毕业，检查原导师名单同步更新。离线时，邀请与费用使用示例，密钥输入禁用。

运行 `npm run ai` 后从本机服务打开，[GatewayPanel.vue](GatewayPanel.vue) 接收启动终端中的管理码与模型配置。此时成员面板和用量页通过 `useMeter` 读取网关当月计量。真实用量与演示数据分开。密钥只随表单发往本机网关，页面不回显，不写入个人存档。详见[模型网关](../../../server/README.md)。

[其他模块](../README.md)
