# 源码导读

这里是 LabTrace 三端与离线演示的前端代码。可选的模型网关见 [server](../server/README.md)。第一次接手时，在仓库根目录执行 `npm ci` 和 `npm run dev`，打开终端中的地址。想先了解同学和老师怎么用，可以按[操作指南](../docs/walkthrough.md)发布一份示例周报。

## 从哪里读起

[main.ts](main.ts) 创建 Vue 应用，注册 Pinia 并载入样式。[App.vue](App.vue) 负责挂载页面、监听键盘和地址变化。业务代码从下列目录进入。

| 目录 | 负责什么 | 什么时候需要改 |
| --- | --- | --- |
| [app](app/README.md) | 侧栏、页面组合、弹窗容器 | 新增菜单或弹窗入口 |
| [features](features/README.md) | 学生、教师和管理员实际使用的功能 | 修改某一张表单或页面 |
| [stores](stores/README.md) | 跨页面状态和操作 | 让多个页面共享同一份记录或所选日期 |
| [domain](domain/README.md) | 数据类型、日期、发布和指导规则 | 改变哪些内容可以被读到 |
| [storage](storage/README.md) | 浏览器存储、旧数据迁移、虚构示例 | 持久化新字段或修改加载方式 |
| [shared](shared/README.md) | 共用组件与 Markdown 渲染 | 调整多处使用的记录行、日历或头像 |
| [styles](styles/README.md) | 主题变量、桌面和手机布局 | 配色、字号和断点 |

## 跟一遍「保存记录」

1. [EntryEditor.vue](features/records/EntryEditor.vue) 绑定标题、正文、标签与可见范围。编辑时暂存的是副本。
2. [editor.ts](stores/editor.ts) 的 `save()` 检查输入并整理标签，调用 [reports.ts](domain/reports.ts) 的 `replaceEntry()` 更新记录，同时收紧旧发布版本中需要撤回的内容。
3. [workspace.ts](stores/workspace.ts) 监听共享数据变化，调用 [local.ts](storage/local.ts) 写回浏览器。存储失败时根组件展示警告。
4. [week.ts](stores/week.ts) 根据所选日期重新计算本周条目。作者确认发布之前，其他读者看不到新写的内容。

## 试着改一处

例如要改「下周计划」的输入提示，只需打开 [WeekSummary.vue](features/reports/WeekSummary.vue)，修改 `placeholder`，在「我的周报」查看效果。要给周报增加一个长期保存的字段，则还要考虑类型、旧数据默认值、发布快照、读者预览、历史版本和导出。

## 协作约定

- 一个组件负责一种界面职责。表单内部临时状态留在组件里，多页面共享的状态交给 Pinia。业务函数接收参数，避免直接读写浏览器或依赖组件。
- 新文件开头说明用途和调用入口，涉及权限、迁移、历史版本的代码说明原因。新增功能时更新对应目录 README 中的操作和验证路径。
- 运行 `npm test` 和 `npm run test:ui`。界面有意变化时，再按[测试说明](../tests/README.md)更新截图。`dist/index.html` 由构建生成，请修改源文件。
- 多人服务端通过[会话与角色校验](../server/platform.mjs)限制读写，详见[架构检查](../docs/platform.md)。

[返回项目首页](../README.md)
