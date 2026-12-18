# 功能模块

每个目录负责一组用户操作。运行 `npm run dev`，在浏览器中打开对应页面，按下表查找实现。每个目录都附有使用示例和回归检查。

| 界面 | 目录 | 首先阅读 |
| --- | --- | --- |
| 今日手记、日期选择 | [journal](journal/README.md) | JournalHeader.vue |
| 写记录、日周视图和搜索 | [records](records/README.md) | EntryEditor.vue |
| 周报草稿、发布、历史和广场 | [reports](reports/README.md) | PublishPreview.vue |
| 成长档案、成员主页、导出 | [archive](archive/README.md) | Profile.vue |
| 项目列表、创建和筛选 | [projects](projects/README.md) | ProjectTimeline.vue |
| 学生周报和导师反馈 | [teacher](teacher/README.md) | Teacher.vue |
| 个人科研、教师助手和实验室知识库 | [ai](ai/README.md) | Assistant.vue |
| 成员与邀请、AI 用量及配置 | [admin](admin/README.md) | Admin.vue |

普通页面由 [PersonalPages.vue](../app/PersonalPages.vue) 组合，弹窗由 [DialogHost.vue](../app/DialogHost.vue) 挂载。科研助手、教师与管理员页面由 [App.vue](../App.vue) 切换。

[返回源码导读](../README.md)
