# 业务规则

这里的 TypeScript 函数处理数据和读者权限，不依赖 Vue、Pinia 或浏览器。页面通过 [index.ts](index.ts) 使用这些函数。在根目录运行 `npm test` 即可单独验证规则。

| 文件 | 核心接口与使用场景 |
| --- | --- |
| [models.ts](models.ts) | `Entry`、`Report`、`Review` 和 `State` 定义记录、发布快照、反馈和整个工作区。 |
| [dates.ts](dates.ts) | `start(day)` 取周一，`week(day)` 返回七天，`weekNo(day)` 计算跨年周序。 |
| [members.ts](members.ts) | `changeRole` 同时清理指导关系，`supervised` 取老师当前指导的学生。旧数据用数组下标作为成员 ID，改动次序需要迁移。 |
| [reports.ts](reports.ts) | `draft` 收集作者草稿，`snapshot` 创建发布副本，`replaceEntry` 处理改动和旧版撤回，`publicReports`、`timeline` 为读者过滤记录。 |
| [reviews.ts](reviews.ts) | `mentorReports` 只列所指导学生的可见周报。`reviewKey` 按老师、作者、周一和发布时间区分版本。 |

## 示例

在仓库根目录用 Node.js 24 运行，查看示例日期所属的周一。

```sh
node --experimental-strip-types --input-type=module -e "import { start } from './src/domain/index.ts'; console.log(start('2027-01-03'))"
```

应输出 `2026-12-28`。更多调用见[业务规则测试](../../tests/core.test.ts)。

## 改权限时必须一起检查

私人记录不进入发布副本。师生专属条目还要核对接收导师和当前指导关系。记录移到另一周或收窄权限后，旧版阅读限制继续生效。项目、搜索和档案应复用同一批过滤后的数据。这里的规则只用于模拟，服务端仍需独立验证。

[返回源码导读](../README.md)
