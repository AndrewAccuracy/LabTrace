# Pinia 状态管理

这里管理多个页面共享的数据。Vue 组件在 `<script setup>` 中调用对应的 store，模板绑定的响应式值用 `storeToRefs` 解构，操作函数可以直接调用。

```ts
import { storeToRefs } from 'pinia'
import { useWeek } from '../../stores/week'

const week = useWeek()
const { weekRows, range } = storeToRefs(week)
// 从 src/features/reports 下的组件调用，打开当前周的发布预览。
const { review } = week
```

| Store | 主要职责 | 常用入口 |
| --- | --- | --- |
| [useWorkspace](workspace.ts) | 载入工作区、保存变更和提示异常 | `db`、`own`、`warning` |
| [useShell](shell.ts) | 页面、日期、读者视角和弹窗 | `go`、`profile`、`show`、`close` |
| [useEditor](editor.ts) | 在记录副本上编辑，独立暂存和丢弃草稿 | `edit`、`save`、`discard` |
| [useWeek](week.ts) | 聚合本周数据、按视角预览、创建发布版本 | `weekRows`、`review`、`publish` |
| [三端会话](session.ts) | 按入口登录、获取授权工作区、退出 | `enter`、`loadState`、`logout` |
| [useAI](ai.ts) | 选择助手任务、读取配置和用量、生成结果、追加草稿 | `open`、`generate`、`appendWeek` |
| [useReading](reading.ts) | 生成当前读者的项目、搜索、档案和广场数据 | `all`、`archive`、`feed`、`readReport` |

工作区不依赖页面。导航使用工作区，编辑、周报和读者视图可以使用二者。业务判断集中在 [domain](../domain/README.md)，本地存储由 [storage](../storage/README.md) 负责。

验证时，编辑一条记录后刷新并从原入口继续写，发布后再切换读者视角。运行 `npm run test:ui` 可以检查这些页面之间的配合。

[返回源码导读](../README.md)
