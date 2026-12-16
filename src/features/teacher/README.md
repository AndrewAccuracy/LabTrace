# 教师工作台

**功能**　按周查看所指导学生的提交情况，阅读已发布内容，保存或修改反馈。

**怎么用**　从侧栏进入「教师工作台」，或在开发地址末尾加 `#teacher`。选择「待批阅」和学生姓名，查看「历周进展」，再返回周报写反馈。只想确认读过，可直接点「标记已批阅」。

## 代码入口

- [Teacher.vue](Teacher.vue) 接收 `db`、`today`，通过 [mentorReports](../../domain/reviews.ts) 获取当前教师可读的发布版本。组件内维护周次、学生和筛选条件。
- [ReviewForm.vue](ReviewForm.vue) 以 `reviewKey(teacher, report)` 区分不同老师和不同版本。输入先写入 `reviewDrafts`，确认后写入 `reviews` 并发出 `finished`。

用学生身份发布一次，保存反馈后重新发布。检查新版回到待批阅、原反馈在学生历史页仍可见，且周报广场看不到反馈。

[其他模块](../README.md)
