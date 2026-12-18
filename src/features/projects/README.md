# 项目空间

**功能**　按研究课题组织已有记录，一条记录可在多个项目中出现。

**怎么用**　在「项目空间」创建项目并选择成员，在项目页写记录时再勾选另一个项目。切换项目，通过月份、标签、成员或里程碑查找同一条记录。

## 代码入口

三端版由创建者邀请，受邀成员登录后从「邀请 · 项目名」进入 [Participation.vue](Participation.vue) 接受或拒绝。接受后才可关联新记录。

- [ProjectList.vue](ProjectList.vue) 显示项目列表。[CreateProject.vue](CreateProject.vue) 将创建者加入成员并打开新项目。
- [ProjectTimeline.vue](ProjectTimeline.vue) 通过 `v-model` 切换读者，对传入的可见记录按项目和条件筛选，再按月份分组。`read` 打开记录，`back` 返回列表。

项目成员关系不会增加阅读权限。改动筛选时，检查两个项目引用同一条记录、周报只显示一次，切换读者后筛选条件会重置。

[其他模块](../README.md)
