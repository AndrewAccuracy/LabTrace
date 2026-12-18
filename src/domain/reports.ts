/* 发布快照与可见范围。写记录用 replaceEntry，其他读者用 publicReports 或 timeline。 */
import { start } from './dates.ts'
import { supervised } from './members.ts'
import type { Entry, Report, State, Viewer } from './models.ts'
export function visible(entries: Entry[], v: Viewer) {
  return entries.filter(
    (e) => v === 'self' || e.access === 'lab' || (v === 'mentor' && e.access === 'mentor'),
  )
}
export function draft(entries: Entry[], s: string, self = 0) {
  return entries.filter((e) => e.author === self && start(e.day) === start(s))
}
export function snapshot(entries: Entry[], s: string): Report {
  const shareable = visible(draft(entries, s), 'mentor')
  if (!shareable.length) throw Error('没有可发布的内容')
  return {
    author: 0,
    monday: start(s),
    published: new Date().toISOString(),
    entries: JSON.parse(JSON.stringify(shareable)),
  }
}
export function latest(reports: Report[]) {
  const current = new Map<string, Report>()
  for (const report of reports) current.set(report.author + '@' + report.monday, report)
  return [...current.values()].reverse()
}
// 收窄权限会作用于历次发布。重新放宽草稿权限时，旧版本仍保持撤回状态。
export function replaceEntry(db: State, next: Entry) {
  const i = db.entries.findIndex((e) => e.id === next.id)
  if (i < 0) {
    db.entries.push(next)
    return
  }
  const rank = { private: 0, mentor: 1, lab: 2 }
  for (const r of db.reports) {
    const old = r.entries.find((e) => e.id === next.id)
    if (!old) continue
    const limit = r.monday !== start(next.day) ? 'private' : next.access
    if (rank[limit] < rank[r.limits?.[next.id] ?? old.access]) {
      r.limits ??= {}
      r.limits[next.id] = limit
    }
  }
  db.entries[i] = next
}
// 项目和档案模拟当前学生的导师，教师工作台显式传入老师 ID。
export function publicReports(
  db: State,
  v: Exclude<Viewer, 'self'>,
  teacher = db.admin.mentors[0],
): Report[] {
  const students = v === 'mentor' ? supervised(db.admin, teacher) : []
  return latest(db.reports).flatMap((r) => {
    // 引入导师分配之前的样例默认发给周明远（ID 3）。
    const recipient = r.recipient ?? 3
    const canRead = students.includes(r.author) && recipient === teacher
    const entries = visible(
      r.entries.map((e) => ({ ...e, access: r.limits?.[e.id] ?? e.access })),
      canRead ? 'mentor' : 'lab',
    )
    const { author, monday, published, summary, plan } = r
    return entries.length ? [{ author, monday, published, summary, plan, entries }] : []
  })
}
export function timeline(db: State, v: Viewer) {
  const rows = publicReports(db, v === 'self' ? 'lab' : v).flatMap((r) => r.entries)
  return v === 'self' ? [...db.entries, ...rows.filter((e) => e.author !== (db.self ?? 0))] : rows
}
