# 手记首页与日期导航

**功能**　展示今天的记录、项目摘要和周报入口。期刊版与经典版共享日期和记录。

**怎么用**　进入「工作台」，点右侧日历选择日期，或在手机端点「选择日期」。点「整理本周周报」进入该周。通过「个人设置 → 外观」预览经典版。

## 代码入口

- [JournalHeader.vue](JournalHeader.vue) 从 Pinia 取得日期、项目和本周记录，连接导航与编辑动作。
- [Journal.vue](Journal.vue) 用 `weekly` 区分每日和每周页头。[IssueDate.vue](IssueDate.vue) 用 `v-model` 更新所选日期。
- [ClassicHero.vue](ClassicHero.vue) 搭配 [Landscape.vue](Landscape.vue) 绘制经典版欢迎区。

改日历后请跨月、跨年选择日期，检查周一到周日的记录一致，点击「回到今天」能复位。

[其他模块](../README.md)
