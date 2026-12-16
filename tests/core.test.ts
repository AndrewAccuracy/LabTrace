/* 业务规则回归。运行 npm test 检查周序、发布快照、阅读范围和指导关系。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import {
  snapshot,
  latest,
  weekNo,
  start,
  add,
  timeline,
  replaceEntry,
  publicReports,
  mentorReports,
  changeRole,
  feedbackFor,
  reviewKey,
  supervised,
} from '../src/domain/index.ts'
import { seed } from '../src/storage/seed.ts'
import { migrateState } from '../src/storage/local.ts'
const day = '2026-12-15'
test('周一为周首，跨年沿用 ISO 周序', () => {
  assert.equal(start('2027-01-03'), '2026-12-28')
  assert.equal(weekNo('2027-01-03'), 53)
  assert.equal(weekNo('2027-01-04'), 1)
  assert.equal(weekNo('2024-12-30'), 1)
})
test('草稿单独保存，同一条记录可关联多个项目，发布后私密记录不进入快照', () => {
  const db = seed(day)
  const [row, secret] = db.entries
  row.projects = [0, 1]
  assert.equal(
    timeline(db, 'lab').some((e) => e.id === row.id),
    false,
  )
  assert.throws(() => snapshot([secret], day))
  const report = snapshot(db.entries, day)
  db.reports.push(report)
  assert.ok(!report.entries.some((e) => e.id === secret.id))
  assert.ok(!timeline(db, 'mentor').some((e) => e.id === secret.id))
  assert.equal(timeline(db, 'self').filter((e) => e.id === row.id).length, 1)
  row.body = '补充的测试结果'
  row.projects.pop()
  const published = timeline(db, 'lab').find((e) => e.id === row.id)!
  assert.notEqual(published.body, row.body)
  assert.deepEqual(published.projects, [0, 1])
  db.reports.push(snapshot(db.entries, day))
  assert.equal(timeline(db, 'lab').find((e) => e.id === row.id)!.body, row.body)
  assert.equal(latest(db.reports).length, db.reports.length - 1)
})
test('收窄可见范围会撤回旧版本，重新放宽后必须主动发布', () => {
  const db = seed(day)
  const [row] = db.entries
  db.reports.push(snapshot(db.entries, day))
  const change = (v: typeof row.access) => replaceEntry(db, { ...row, access: v })
  const can = (v: 'lab' | 'mentor') => timeline(db, v).some((e) => e.id === row.id)
  change('mentor')
  assert.equal(can('lab'), false)
  assert.equal(can('mentor'), true)
  change('private')
  assert.equal(can('mentor'), false)
  change('lab')
  assert.equal(can('lab'), false)
  assert.equal(can('mentor'), false)
  db.reports.push(snapshot(db.entries, day))
  assert.equal(can('lab'), true)
})
test('移到另一周后，旧周不再公开该记录或空周报', () => {
  const db = seed(day)
  const [row] = db.entries
  db.reports.push(snapshot([row], day))
  replaceEntry(db, { ...row, day: add(day, 7) })
  assert.equal(
    publicReports(db, 'lab').filter((r) => r.author === 0 && r.monday === start(day)).length,
    0,
  )
  assert.equal(
    timeline(db, 'mentor').some((e) => e.id === row.id),
    false,
  )
})

test('换导师和毕业后解除指导关系，新导师只能读到旧周报里的实验室公开内容', () => {
  const db = seed(day)
  const forLin = (teacher: number) =>
    mentorReports(db, teacher).find((r) => r.author === 1 && r.monday === start(day))
  assert.equal(forLin(3)?.entries.length, 2)
  changeRole(db.admin, 5, '老师')
  db.admin.mentors[1] = 5
  assert.equal(forLin(3), undefined)
  assert.ok(!timeline(db, 'mentor').some((e) => e.author === 1 && e.access === 'mentor'))
  assert.deepEqual(
    forLin(5)?.entries.map((e) => e.access),
    ['lab'],
  )
  changeRole(db.admin, 5, '已毕业')
  assert.equal(db.admin.mentors[1], -1)
  assert.equal(forLin(5), undefined)
  changeRole(db.admin, 2, '已毕业')
  assert.deepEqual(supervised(db.admin, 3), [0, 4])
})
test('反馈对应发布版本，重新发布不继承旧批阅状态，学生仍能查看原反馈', () => {
  const db = seed(day)
  const r = mentorReports(db, 3).find((r) => r.author === 4 && r.monday === start(day))!
  assert.equal(feedbackFor(db, r).length, 1)
  const revision = { ...r, published: day + 'T23:00:00' }
  db.reports.push(revision)
  assert.equal(feedbackFor(db, revision).length, 0)
  assert.notEqual(reviewKey(3, revision), reviewKey(3, r))
  assert.equal(feedbackFor(db, r).length, 1)
})
test('旧版数据迁移保留已有周报并排除失效导师', () => {
  const old = JSON.parse(JSON.stringify(seed(day)))
  delete old.admin.mentors
  delete old.reviews
  delete old.reviewDrafts
  old.admin.roles[3] = '已毕业'
  const db = migrateState(old)
  assert.deepEqual(db.reports, old.reports)
  assert.equal(db.admin.mentors[0], -1)
  assert.deepEqual(db.reviews, {})
  assert.deepEqual(db.reviewDrafts, {})
})
