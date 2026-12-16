# 样式与主题

[样式入口](index.css) 由 main.ts 引入。运行 `npm run dev` 后，使用顶栏月亮图标切换深浅主题，在「个人设置」切换期刊版和经典版。

| 调整目标 | 对应文件 |
| --- | --- |
| 纸色、文字、边线、项目和日历色阶 | [theme.css](theme.css) 和 [期刊主题](journal.css) |
| 全局控件、侧栏、列表、表单 | [base](base.css)、[shell](shell.css)、[lists](lists.css)、[forms](forms.css) |
| 今日手记与周报的日历和摘要 | [issue.css](issue.css) |
| 教师和管理工作区 | [共用布局](desks.css)、[教师](teacher.css)、[管理员](admin.css) |
| 窄屏适配 | [基础页面](responsive.css)、[期刊](issue-mobile.css)、[工作区](desk-mobile.css) |

尽量沿用已有颜色变量。全局样式按基础、期刊和工作区的顺序加载，移动导入顺序可能改变优先级。项目字体来自 [fonts](../fonts/README.md)。

修改后运行 `npm run test:ui`，并在深色、浅色和手机布局下检查。需要更新手册时再[生成截图](../../tests/README.md)。

[返回源码导读](../README.md)
