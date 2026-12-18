# 应用入口与导航

这里决定页面如何组合、点击侧栏会去哪里、弹窗在哪打开。运行 `npm run dev` 后切换侧栏中的「我的记录」「教师工作台」与「实验室管理」，即可观察三种入口。

| 文件 | 用法 |
| --- | --- |
| [App.vue](../App.vue) | 挂载主框架与两个角色工作区。处理地址变化、Esc 和 Ctrl / ⌘ + K。 |
| [Sidebar.vue](Sidebar.vue) · [TopBar.vue](TopBar.vue) | 侧栏声明菜单项，顶栏显示路径、主题和搜索入口。 |
| [PersonalPages.vue](PersonalPages.vue) · [PageHeading.vue](PageHeading.vue) | 组合普通页面和日周视图，按场景显示新建、写记录或导出按钮。 |
| [DialogHost.vue](DialogHost.vue) | 将弹窗名映射到内容组件，统一处理焦点、滚动和关闭。 |
| [Login.vue](Login.vue) · [AccountForm.vue](AccountForm.vue) | 三端启动后登录，左下角个人设置更改姓名、头像、密码。 |
| [Settings.vue](Settings.vue) | 从「个人设置」调整日历和期刊、经典版式。 |

## 接入一个页面或弹窗

在 [shell.ts](../stores/shell.ts) 扩展 `Page` 或 `Modal` 类型。普通页面在侧栏注册并在 PersonalPages 挂载，弹窗在 DialogHost 增加分支。通过 `useShell().go('我的周报')` 或 `useShell().show('个人设置')` 打开。跳转项目和档案分别使用 `toProject(id)` 和 `profile(id)`，以便重置上一个页面的读者身份。

用 `#ai`、`#teacher` 和 `#admin` 检查直接打开与刷新，手机布局下再确认选择菜单后侧栏收起。自动验证见[浏览器测试](../../tests/README.md)。

[返回源码导读](../README.md)
