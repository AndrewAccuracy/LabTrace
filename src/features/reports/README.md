# 周报与发布

**功能**　将本周记录汇总成周报，提供两种阅读预览，保存发布快照，展示历史反馈和实验室公开动态。

**怎么用**　进入「我的周报」，填写总结与计划，在「发布预览」依次核对成员和导师视角，再确认发布。在「已发布周报」展开周次回看反馈。

## 代码入口

- [WeekSummary.vue](WeekSummary.vue) 按周一日期保存两段草稿。[PublishPreview.vue](PublishPreview.vue) 调用 [useWeek](../../stores/week.ts) 的 `publish()` 生成快照。
- [ReportHistory.vue](ReportHistory.vue) 展示作者的周报与版本反馈。重新发布时保留旧版反馈。
- [ReportFeed.vue](ReportFeed.vue) 和 [PublicReport.vue](PublicReport.vue) 使用 [useReading](../../stores/reading.ts) 的公开数据，避免从作者草稿中读取未公开内容。

验证时分别写一条公开记录、一条师生专属记录和一条私人记录。检查两种预览、周报广场及教师工作台。总结和计划会随可读周报共享，需单独核对。改权限规则请同步更新[业务测试](../../../tests/core.test.ts)。

[其他模块](../README.md)
