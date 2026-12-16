/** 本地存储兼容性测试。npm test 在内存中模拟旧版浏览器存档，不访问真实用户数据。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { localRepository } from '../src/storage/local.ts'
import { seed } from '../src/storage/seed.ts'

const today = '2026-12-16'
function fixture() {
  const values = new Map<string, string>()
  const store = localRepository({
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  })
  return { values, store }
}

test('沿用原工作区、记录草稿和经典版偏好的键，读取后保留本人的数据', () => {
  const { values, store } = fixture()
  const saved = seed(today)
  saved.readme = '已有的个人介绍'
  const draft = { row: { ...saved.entries[0], title: '尚未保存' }, tags: '测试' }
  values.set('labtrace.demo.2', JSON.stringify(saved))
  values.set('labtrace.demo.2.draft', JSON.stringify({ one: draft }))
  values.set('labtrace.layout', 'classic')
  const db = store.load(today)
  assert.equal(db.readme, saved.readme)
  assert.deepEqual(db.reports, saved.reports)
  assert.deepEqual(store.loadDrafts(), { one: draft })
  assert.equal(store.loadLayout(), false)
  store.saveDrafts({})
  store.saveLayout(true)
  assert.equal(store.loadLayout(), true)
  assert.deepEqual(store.loadDrafts(), {})
  assert.equal(store.load(today).readme, saved.readme)
})
test('新工作区首次打开不自动写盘，保存后能恢复导师反馈与周报版本', () => {
  const { values, store } = fixture()
  const db = store.load(today)
  assert.equal(values.size, 0)
  db.plans[today] = '复核失败样本'
  store.save(db)
  db.plans[today] = '尚未保存的计划'
  const loaded = store.load(today)
  assert.equal(loaded.plans[today], '复核失败样本')
  assert.deepEqual(loaded.reviews, db.reviews)
  assert.deepEqual(loaded.reports, db.reports)
})
test('损坏的工作区与草稿不会被当成新数据直接覆盖', () => {
  const { values, store } = fixture()
  for (const raw of ['{', 'null', '[]']) {
    values.set('labtrace.demo.2', raw)
    values.set('labtrace.demo.2.draft', raw)
    assert.throws(() => store.load(today))
    assert.throws(() => store.loadDrafts())
    assert.equal(values.get('labtrace.demo.2'), raw)
    assert.equal(values.get('labtrace.demo.2.draft'), raw)
  }
})
