/** 多人模型调用。重新读取会话有权访问的原文，对照材料预览，禁止伪造作者或范围。 */
import { initialConfig, describe, configure } from './config.mjs'
import { infer, monthOf } from './inference.mjs'
import { check } from './accounts.mjs'
import { workspace } from './workspace.mjs'
import { people } from '../src/domain/index.ts'
import { candidates, pack } from '../src/features/ai/sources.ts'
import { sectionOf, tasks } from '../src/features/ai/catalog.ts'

export function models(db, env, send) {
  let config = initialConfig(env),
    busy = false
  const monthly = () =>
    db
      .prepare("SELECT data FROM usage WHERE json_extract(data,'$.month')=?")
      .all(monthOf())
      .map((r) => JSON.parse(r.data))
  return async (me, task, b) => {
    const admin = me.role === 'admin'
    if (task === 'config') {
      check(admin && b.config?.revision === config.revision)
      check(!busy, '模型正在运行', 429)
      config = configure(b.config, config)
    }
    if (task === 'status' || task === 'config') {
      const view = describe(config)
      if (!admin) view.local.base = ''
      return { config: view, usage: monthly().filter((r) => admin || r.actor === me.id) }
    }
    check(!admin && task === 'generate' && typeof b.task === 'string' && Object.hasOwn(tasks, b.task))
    check(!busy, '请稍后再试', 429)
    const teacher = sectionOf(b.task) === 'teacher'
    check(!teacher || me.role === 'teacher')
    const { state, users } = workspace(db, me)
    people.splice(0, people.length, ...users.map((u) => [u.name, u.degree]))
    check(
      Array.isArray(b.ids) &&
        b.ids.length <= 40 &&
        typeof b.question === 'string' &&
        typeof b.date === 'string',
    )
    const rows = candidates(state, {
      task: b.task,
      teacher: me.id,
      student: -1,
      date: b.date,
      privateNotes: true,
      question: b.question,
    })
    const byId = new Map(rows.map((row) => [row.id, row]))
    const chosen = b.ids.map((id) => byId.get(id))
    check(chosen.every(Boolean), '部分原文已不可见，请刷新材料', 409)
    const documents = pack(chosen, b.task, b.question).map((s) => s.data)
    check(JSON.stringify(documents) === JSON.stringify(b.documents), '材料已更新，请刷新后核对', 409)
    busy = true
    try {
      const reply = await infer(config, { ...b, documents, actor: me.id }, monthly(), send)
      db.prepare('INSERT INTO usage VALUES(?)').run(JSON.stringify(reply.usage))
      return reply
    } finally {
      busy = false
    }
  }
}
