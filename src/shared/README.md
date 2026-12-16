# 共用组件与展示规则

这里放多个页面重复使用的组件。组件接收父页面已经筛选过的数据，父页面处理业务事件。

- [EntryRow.vue](EntryRow.vue) 接收 `entry` 与 `projects`，传入 `long` 可显示作者和日期。点击事件交给编辑器或只读预览。
- [Calendar.vue](Calendar.vue) 接收 `today`、`mode` 和 `rows`，点击日期发出 `pick`。传入的记录必须符合当前读者的权限。
- [Avatar.vue](Avatar.vue) 根据成员 ID 显示头像。[DeskHeader.vue](DeskHeader.vue) 与 [DeskArt.vue](DeskArt.vue) 组合教师和管理页头。
- [ui.ts](ui.ts) 统一日期、中文标签、图标、项目颜色及 Markdown 渲染。正文使用 `md.render(text)`，保留原始 HTML 和图片禁用设置。

改动后对照工作台、个人档案和周报列表，检查匿名或私密内容是否意外显示，再运行 `npm run test:ui`。

[返回源码导读](../README.md)
