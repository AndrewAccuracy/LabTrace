# 记录编辑与搜索

**功能**　用 Markdown 编辑每日记录，暂存草稿、标记里程碑、设置可见范围和关联多个项目。

**怎么用**　在「我的记录」点「写记录」，输入标题和正文，点「预览」检查排版，再保存。周视图可以补记其他日期。Ctrl / ⌘ + K 搜索标题、正文、项目、标签或作者。

## 代码入口

- [RecordList.vue](RecordList.vue) 渲染日周列表。周报页通过插槽挂载周总结表单。
- [EntryEditor.vue](EntryEditor.vue) 使用 [useEditor](../../stores/editor.ts)。`edit()` 新建记录，`edit(entry)` 打开已有记录，`edit(entry, entry.day, true)` 强制只读。
- [RecordSearch.vue](RecordSearch.vue) 只过滤当前读者能看的记录。访客通过日历进入时只展示所选日期。

新草稿用日期和入口项目标识，已有记录用记录 ID。验证时先输入内容并刷新，从原入口找回草稿，再检查「丢弃草稿」不会删除已保存记录。

[其他模块](../README.md)
