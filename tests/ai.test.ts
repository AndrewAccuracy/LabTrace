/** 材料权限、检索、推理及费用边界。所有网络调用均注入测试替身。 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { seed } from '../src/storage/seed.ts'
import { replaceEntry, changeRole } from '../src/domain/index.ts'
import { candidates, selectSources, pack, searchSources } from '../src/features/ai/sources.ts'
import { tasks, sectionOf, cloudAllowed, type Task } from '../src/features/ai/catalog.ts'
import { excerpts } from '../src/features/ai/excerpts.ts'
import { initialConfig, configure, describe } from '../server/config.mjs'
import { infer, monthOf } from '../server/inference.mjs'

const date = '2026-12-16'
const options = { teacher: 3, student: -1, date, privateNotes: false, question: 'CLIP' }
const find = (task: Task, db = seed(date)) => candidates(db, { ...options, task })
test('每个任务都能从对应范围构建材料，离线摘录不依赖模型', () => {
  assert.equal(Object.keys(tasks).length, 13)
  for (const task of Object.keys(tasks) as Task[]) {
    const rows = find(task)
    const question = task === 'track' ? '长文本' : 'CLIP'
    const selected = selectSources(rows, task, question, rows[0].id)
    const documents = pack(selected, task).map((r) => r.data)
    assert.ok(documents.length, task)
    assert.ok(documents.every((d) => d.access !== 'private'))
    const request = { task, actor: 0, documents, question }
    assert.ok(excerpts(request))
    if (sectionOf(task) === 'teacher') assert.equal(cloudAllowed(request), false)
  }
})
test('个人手记可以主动纳入私密材料，周报总结始终排除私密和师生内容', () => {
  const db = seed(date)
  const rows = candidates(db, { ...options, task: 'ask', privateNotes: true })
  assert.ok(rows.some((s) => s.data.access === 'private'))
  assert.ok(rows.every((s) => s.entry.author === 0))
  assert.ok(
    candidates(db, { ...options, task: 'week', privateNotes: true }).every(
      (s) => s.data.access === 'lab',
    ),
  )
  const long = pack(rows, 'graduate')
  assert.equal(long.length, 40)
  assert.equal(long.at(-1)!.id, rows.at(-1)!.id)
})
test('知识库只召回可读已发布材料，不泄露修改后的草稿、撤回记录、导师问题和反馈', () => {
  const db = seed(date)
  const lab = () => find('library', db)
  const clip = searchSources(lab(), '我们实验室之前有没有人做过 CLIP 模型的微调？遇到过什么问题？')
  assert.deepEqual(
    clip.map((s) => s.data.author),
    ['林知夏'],
  )
  assert.equal(searchSources(lab(), 'XYZZY 模型微调').length, 0)
  assert.ok(lab().every((s) => s.data.access === 'lab' && !s.data.body.includes('导师反馈')))
  const e = lab().find((s) => s.entry.author === 0)!.entry
  replaceEntry(db, { ...e, body: '尚未发布' })
  assert.ok(lab().some((s) => s.id === e.id && s.data.body === e.body))
  replaceEntry(db, { ...e, access: 'private' })
  assert.ok(!lab().some((s) => s.id === e.id))
})
test('长材料围绕命中的关键词节选，周报数量较多时保留每位学生', () => {
  const row = find('library')[0]
  row.data.body = '段'.repeat(6000) + 'CLIP 关键证据'
  assert.match(pack([row], 'library', 'CLIP')[0].data.body, /关键证据/)
  const rows = Array.from({ length: 100 }, (_, i) => ({
    ...row,
    entry: { ...row.entry, author: i === 1 ? 2 : 1 },
  }))
  const sample = pack(rows, 'overview')
  assert.equal(sample.length, 40)
  assert.ok(sample.some((r) => r.entry.author === 2))
})
test('教师助手按指导关系和发布版本读取反馈，调整关系后不能再读', () => {
  const db = seed(date)
  assert.ok(find('help', db).some((s) => s.data.access === 'mentor'))
  const history = () => candidates(db, { ...options, task: 'direction', student: 4 })
  assert.ok(history().some((s) => s.data.body.includes('导师反馈')))
  changeRole(db.admin, 4, '已毕业')
  assert.equal(history().length, 0)
  db.reports.filter((r) => r.author === 1).forEach((r) => (r.recipient = 5))
  assert.ok(!find('help', db).some((s) => s.data.access === 'mentor'))
})
const config = initialConfig({
  CLOUD_BASE_URL: 'https://mock.invalid/v1',
  CLOUD_MODEL: 'mock',
  CLOUD_API_KEY: 'fake-key',
  CLOUD_PRICE_IN: '10',
  CLOUD_PRICE_OUT: '20',
})
const req = {
  actor: 0,
  revision: config.revision,
  route: 'cloud',
  task: 'library',
  confirmed: true,
  question: 'CLIP',
  documents: [find('library')[0].data],
}
test('配置脱敏、更换地址清除旧凭据，按上海时间换月', () => {
  assert.ok(!JSON.stringify(describe(config)).includes('fake-key'))
  assert.throws(
    () =>
      configure(
        { ...describe(config), cloud: { model: 'new', base: 'https://other.invalid/v1' } },
        config,
      ),
    /Key/,
  )
  assert.throws(() => initialConfig({ LOCAL_BASE_URL: 'https://mock.invalid' }), /回环/)
  assert.equal(monthOf(new Date('2026-12-31T16:00:00Z')), '2027-01')
})
test('云端拒绝未确认、师生、私密、过期配置和超出预算的请求，本机断开没有自动转发', async () => {
  const urls: string[] = []
  const fail = async (url: string) => {
    urls.push(url)
    throw Error('failed')
  }
  for (const change of [
    { confirmed: false },
    { revision: 'old' },
    { task: 'meeting' },
    ...['mentor', 'private'].map((access) => ({
      task: 'ask',
      documents: [{ ...req.documents[0], access }],
    })),
  ]) {
    await assert.rejects(infer(config, { ...req, ...change }, [], fail), /云端|配置已更新/)
  }
  for (const key of ['lab', 'individual'])
    await assert.rejects(infer({ ...config, [key]: 1 }, req, [], fail), /额度/)
  assert.equal(urls.length, 0)
  await assert.rejects(infer(config, { ...req, route: 'local' }, [], fail), /本地/)
  assert.deepEqual(urls, [config.local.base + '/chat/completions'])
})
test('兼容接口实报或估算用量，按输入输出分别计费', async () => {
  const send = (usage?: object) => async () => ({
    ok: true,
    json: async () => ({ choices: [{ message: { content: '结果 [1]' } }], usage }),
  })
  const { usage } = await infer(config, req, [], send({ prompt_tokens: 50, completion_tokens: 10 }))
  assert.equal(usage.estimated, false)
  assert.equal(usage.cost, 0.0007)
  assert.equal((await infer(config, req, [], send())).usage.estimated, true)
})
