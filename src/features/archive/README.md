# 成长档案与个人导出

**功能**　按人回顾记录、日历和里程碑，维护个人 README，下载个人 Markdown。

**怎么用**　进入「成长档案」，编辑介绍，点「只看里程碑」筛选。当前档案仅显示本人日历，导师在教师端查看所指导学生可见的记录。点「导出记录」下载文件。

## 代码入口

- [Profile.vue](Profile.vue) 通过 [useReading](../../stores/reading.ts) 获得当前成员的记录。[Members.vue](Members.vue) 是实验室成员列表入口。
- [EditReadme.vue](EditReadme.vue) 只在明确保存时更新介绍。[CalendarCard.vue](CalendarCard.vue) 在首页展示本人的记录日历。
- [download.ts](download.ts) 的 `downloadArchive()` 从本人工作区生成文件。它包括私密记录，不含全部发布版本和导师反馈。

[Graph.vue](Graph.vue) 使用 [graph.ts](graph.ts) 将 `[[记录标题]]`、标签和项目绘制成可缩放知识图谱。可从侧栏打开，点击节点查看关联和原文。

测试隐藏日历后分别使用本人和教师账号查看。导出时确认个人备忘存在、他人记录未进入文件。请用虚构数据测试。

[其他模块](../README.md)
