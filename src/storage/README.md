# 本地存储与数据兼容

这里负责把浏览器里的数据转换为工作区状态。[local.ts](local.ts) 提供读写接口和迁移逻辑，[seed.ts](seed.ts) 创建虚构演示数据。打开应用后首次写入记录，再刷新页面，可以验证保存结果。

| 浏览器存储键 | 内容 | 入口 |
| --- | --- | --- |
| `labtrace.demo.2` | 记录、项目、周报、反馈、个人介绍和管理配置 | `load(today)`、`save(db)` |
| `labtrace.demo.2.draft` | 编辑中的记录及标签输入 | `loadDrafts()`、`saveDrafts(drafts)` |
| `labtrace.layout` | 期刊版或经典版偏好 | `loadLayout()`、`saveLayout(journal)` |

## 修改存档格式

1. 更新 [models.ts](../domain/models.ts) 的类型，给新用户补充示例或默认值。
2. 给 `migrateState` 增加旧数据缺字段时的处理，保留已有用户记录。不要依靠清空浏览器解决兼容问题。
3. 在 [storage.test.ts](../../tests/storage.test.ts) 中使用 `localRepository` 注入内存读写接口，模拟旧格式、写入后读回和无效内容，运行 `npm test`。

读取工作区失败时，页面显示警告并进入临时预览，禁止将示例写回原工作区。当前浏览器的本地存储没有跨设备同步和完整备份能力。

[返回源码导读](../README.md)
