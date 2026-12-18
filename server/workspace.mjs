/** 服务端按当前身份构造工作区。发布内容与个人笔记分表保存，管理端不返回科研正文。 */
import {
  adminDefaults,
  latest,
  reviewKey,
  versionKey,
  replaceEntry,
  start,
  iso,
} from '../src/domain/index.ts'
import { check, field, roster, user } from './accounts.mjs'
const read = (db, sql, ...args) =>
  db
    .prepare(sql)
    .all(...args)
    .map((r) => JSON.parse(r.data))
const labels = { teacher: '老师', student: '学生', admin: '管理员' }
const projects = (db) => read(db, 'SELECT data FROM projects ORDER BY id')
const entries = (db, id) => read(db, 'SELECT data FROM entries WHERE author=?', id)
const reports = (db, id) => read(db, 'SELECT data FROM reports WHERE author=? ORDER BY rowid', id)
export function workspace(db, me) {
  const users = roster(db),
    id = me.id
  const admin = {
    ...adminDefaults(),
    roles: users.map((u) => labels[u.role]),
    mentors: users.map((u) => u.mentor),
  }
  const state = {
    self: id,
    admin,
    entries: [],
    reports: [],
    reviews: {},
    reviewDrafts: {},
    projects: [],
    summaries: {},
    plans: {},
    readme: me.readme,
    mode: me.mode,
  }
  if (me.role === 'admin') return { users, state }
  for (const account of users)
    if (account.id !== id) {
      delete account.username
      if (account.mentor !== id) delete account.mode
    }
  state.entries = entries(db, id)
  state.projects = projects(db).map((p) => ({
    ...p,
    pending: p.owner === id ? p.pending : p.pending.filter((i) => i === id),
  }))
  for (const row of db.prepare('SELECT * FROM drafts WHERE author=?').all(id)) {
    state.summaries[row.week] = row.summary
    state.plans[row.week] = row.plan
  }
  state.reports = reports(db, id)
  const allowed = new Set()
  for (const r of latest(
    read(db, 'SELECT data FROM reports WHERE author<>? ORDER BY rowid', id),
  ).reverse()) {
    const mentor = me.role === 'teacher' && users[r.author].mentor === id && r.recipient === id
    const visible = r.entries
      .map((e) => ({ ...e, access: r.limits?.[e.id] ?? e.access }))
      .filter((e) => e.access === 'lab' || (mentor && e.access === 'mentor'))
    if (!visible.length) continue
    const { limits, ...rest } = r
    state.reports.push({ ...rest, entries: visible })
    if (mentor) allowed.add(reviewKey(id, r))
  }
  for (const row of db.prepare('SELECT * FROM feedback WHERE author=? OR teacher=?').all(id, id)) {
    if (row.author === id || allowed.has(row.id)) state.reviews[row.id] = JSON.parse(row.data)
  }
  return { users, state }
}
function day(s) {
  check(
    typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s) && iso(new Date(s + 'T12:00:00')) === s,
    '日期无效',
    400,
  )
  return s
}
function saveEntry(db, author, e) {
  const id = field(e.id, 100)
  check(/^[\w-]{8,100}$/.test(id) && !['__proto__', 'constructor', 'prototype'].includes(id))
  const prev = db.prepare('SELECT author FROM entries WHERE id=?').get(id)
  check(!prev || prev.author === author)
  const list = projects(db)
  check(
    Array.isArray(e.projects) &&
      e.projects.every((i) => Number.isInteger(i) && list[i]?.people.includes(author)),
    '请先加入关联项目',
    400,
  )
  check(
    ['lab', 'mentor', 'private'].includes(e.access) &&
      Array.isArray(e.tags) &&
      e.tags.length <= 60 &&
      /^\d\d:\d\d$/.test(e.time),
  )
  const entry = {
    id,
    author,
    title: field(e.title, 100),
    day: day(e.day),
    body: field(e.body, 100000),
    time: field(e.time, 5),
    tags: e.tags.map((t) => field(t, 80)),
    projects: [...new Set(e.projects)],
    star: e.star === true,
    access: e.access,
  }
  if (prev) {
    const state = { entries: entries(db, author), reports: reports(db, author) }
    replaceEntry(state, entry)
    for (const r of state.reports)
      if (r.limits)
        db.prepare('UPDATE reports SET data=? WHERE version=?').run(JSON.stringify(r), versionKey(r))
  }
  db.prepare('INSERT OR REPLACE INTO entries VALUES(?,?,?)').run(id, author, JSON.stringify(entry))
}
function project(db, me, task, b) {
  const list = projects(db),
    id = task === 'project' ? list.length : b.id
  check(Number.isInteger(id))
  const p =
    task === 'project'
      ? {
          owner: me.id,
          name: field(b.name, 40),
          description: field(b.description, 2000, true),
          people: [me.id],
          pending: [],
        }
      : list[id]
  check(p)
  if (task === 'respond') {
    check(p.pending.includes(me.id))
    p.pending = p.pending.filter((i) => i !== me.id)
    if (b.accept === true) p.people.push(me.id)
  } else {
    check(p.owner === me.id && Array.isArray(b.invite))
    for (const i of b.invite) {
      check(Number.isInteger(i) && ['teacher', 'student'].includes(user(db, i)?.role))
      if (!p.people.includes(i) && !p.pending.includes(i)) p.pending.push(i)
    }
  }
  db.prepare('INSERT OR REPLACE INTO projects VALUES(?,?,?)').run(id, p.owner, JSON.stringify(p))
}
export function change(db, me, task, b) {
  const id = me.id
  if (task === 'profile') {
    const avatar = field(b.avatar, 120000, true)
    check(!avatar || /^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(avatar), '头像格式不支持', 400)
    db.prepare('UPDATE users SET name=?,avatar=? WHERE id=?').run(field(b.name, 32).trim(), avatar, id)
    return
  }
  check(me.role !== 'admin')
  if (task === 'entry') return saveEntry(db, id, b.entry)
  if (['respond', 'project', 'invite'].includes(task)) return project(db, me, task, b)
  if (task === 'preferences') {
    check(['单色', '活跃度', '隐藏'].includes(b.mode))
    db.prepare('UPDATE users SET readme=?,mode=? WHERE id=?').run(
      field(b.readme, 50000, true),
      b.mode,
      id,
    )
    return
  }
  if (task === 'review') {
    check(me.role === 'teacher')
    const r = workspace(db, me).state.reports.find(
      (r) => r.recipient === id && reviewKey(id, r) === b.key && user(db, r.author).mentor === id,
    )
    check(r, '周报已更新或指导关系已变更，请刷新', 409)
    const data = { teacher: id, text: field(b.text, 20000, true), at: new Date().toISOString() }
    db.prepare('INSERT OR REPLACE INTO feedback VALUES(?,?,?,?)').run(
      b.key,
      r.author,
      id,
      JSON.stringify(data),
    )
    return
  }
  check(['publish', 'draft'].includes(task))
  const monday = start(day(b.week)),
    summary = field(b.summary, 50000, true),
    plan = field(b.plan, 50000, true)
  db.prepare('INSERT OR REPLACE INTO drafts VALUES(?,?,?,?)').run(id, monday, summary, plan)
  if (task === 'draft') return
  const rows = entries(db, id).filter((e) => start(e.day) === monday && e.access !== 'private')
  check(
    rows.length && JSON.stringify(rows) === JSON.stringify(b.entries),
    '记录有变化，请刷新核对后再发布',
    409,
  )
  const r = {
    author: id,
    monday,
    entries: rows,
    published: new Date().toISOString(),
    recipient: me.mentor,
    summary,
    plan,
  }
  db.prepare('INSERT INTO reports VALUES(?,?,?)').run(versionKey(r), id, JSON.stringify(r))
}
