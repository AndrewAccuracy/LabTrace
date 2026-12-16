# 实验室管理

**功能**　维护示例名册、身份和指导关系，演示邀请码以及 AI 用量与费用。

**怎么用**　进入「实验室管理」或打开 `#admin`。搜索学生并选择指导老师，在教师工作台核对名单。进入「模型配置」修改额度或单价，保存后到「AI 用量」查看变化。

## 代码入口

- [Admin.vue](Admin.vue) 通过 `v-model` 接收管理配置，切换三个面板并缓存未提交的表单。
- [MembersPanel.vue](MembersPanel.vue) 处理名册和邀请。身份变更调用 [changeRole](../../domain/members.ts) 清理旧关系。
- [UsagePanel.vue](UsagePanel.vue) 展示成员用量，[ModelPanel.vue](ModelPanel.vue) 编辑配置。[usage.ts](usage.ts) 提供示例输入量、输出量、调用次数和每百万 Token 计价公式。

验证时将学生改为已毕业，检查原导师名单同步更新。邀请码仅供演示，模型接口和密钥输入均已禁用，不要在本模块写入真实凭据。

[其他模块](../README.md)
