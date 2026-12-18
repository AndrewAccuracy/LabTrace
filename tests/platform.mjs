/** 临时数据库与三个真正独立的端口。用隔离浏览器验证授权、项目、日历、发布和回传。 */
import { chromium } from 'playwright'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import assert from 'node:assert/strict'
import { platform } from '../server/platform.mjs'
const dir = await mkdtemp(tmpdir() + '/labtrace-')
const { db, servers } = platform(dir, {}, async () => ({
  ok: true,
  json: async () => ({
    choices: [{ message: { content: '参考原文 [1]' } }],
    usage: { prompt_tokens: 10, completion_tokens: 6 },
  }),
}))
const passwords = Object.fromEntries(
  (await readFile(dir + '/initial-accounts.txt', 'utf8'))
    .trim()
    .split('\n')
    .map((row) => row.split('\t')),
)
const browser = await chromium.launch()
try {
  for (const s of servers) await new Promise((r) => s.listen(0, '127.0.0.1', r))
  const [student, teacher, admin] = servers.map((s) => 'http://127.0.0.1:' + s.address().port)
  const button = (p, name) => p.getByRole('button', { name, exact: true }).first().click()
  const nav = (p, name) => button(p.locator('aside'), name)
  const errors = []
  const shot = async (p, file) => {
    if (!process.env.SHOTS) return
    await p.locator('.toast').waitFor({ state: 'hidden' })
    await p.mouse.move(0, 0)
    await p.screenshot({ path: 'docs/' + file + '.png', fullPage: true })
  }
  async function login(origin, name) {
    const p = await browser.newPage({ viewport: { width: 1390, height: 900 } })
    p.on('pageerror', (e) => {
      console.error(e.message)
      errors.push(e.message)
    })
    p.on('response', (r) => {
      if (r.status() >= 400) console.log(r.status(), r.url())
    })
    p.setDefaultTimeout(5000)
    await p.addInitScript(() => Object.defineProperty(crypto, 'randomUUID', { value: undefined }))
    await p.goto(origin)
    if (name === 'master01') await shot(p, 'portal-login')
    await p.getByLabel('账号', { exact: true }).fill(name)
    await p.getByLabel('密码', { exact: true }).fill(passwords[name])
    await button(p, '登录')
    await p.locator('aside').waitFor()
    return p
  }
  const token = (p) => p.evaluate(() => sessionStorage.getItem('labtrace-session'))
  const request = async (p, origin, path = 'state', body) =>
    fetch(origin + '/api/' + path, {
      method: body ? 'POST' : 'GET',
      headers: { Authorization: 'Bearer ' + (await token(p)), 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
  const state = async (p, origin) => (await (await request(p, origin)).json()).state
  const a = await login(admin, 'admin')
  await shot(a, 'portal-admin')
  await a.getByLabel('姓名', { exact: true }).fill('测试同学')
  await a.getByLabel('账号', { exact: true }).fill('student03')
  await button(a, '生成账号和密码')
  passwords.student03 = await a.locator('code').innerText()
  await button(a, '已记录，隐藏')
  const other = await login(student, 'student03')
  const s = await login(student, 'master01')
  assert.equal((await request(s, admin)).status, 401)
  assert.equal((await request(s, student, 'create', { role: 'teacher' })).status, 403)
  assert.equal((await request(s, student, 'review', { key: 'fake' })).status, 403)
  assert.equal((await request(s, student, 'ai/generate', { task: 'overview' })).status, 403)
  assert.equal((await request(s, student, 'ai/config', {})).status, 403)
  await s.goto(student + '/#admin')
  assert.equal(await s.locator('.desk.admin').count(), 0)
  await nav(s, '项目空间')
  await button(s.locator('main'), '新建项目')
  const dialog = s.locator('dialog')
  await dialog.getByLabel('项目名称').fill('图文检索研究')
  await dialog.getByLabel('陈屿').check()
  await button(dialog, '创建项目')
  await s.getByText(/等待回应/).waitFor()
  const p = await login(student, 'phd01')
  await nav(p, '邀请 · 图文检索研究')
  await button(p, '接受邀请')
  await p.locator('.members').getByText('陈屿').waitFor()
  await nav(s, '我的记录')
  async function write(title, access, body) {
    await button(s, '写记录')
    await dialog.getByPlaceholder('记录标题').fill(title)
    await dialog.locator('textarea').fill(body)
    await dialog.getByLabel('发布后可见范围').selectOption(access)
    await dialog.getByPlaceholder('标签，用空格分隔').fill('CLIP 检索')
    await dialog.getByLabel('图文检索研究').check()
    await button(dialog, '保存记录')
    await dialog.waitFor({ state: 'hidden' })
  }
  await write('基线对照', 'lab', '固定种子复现 CLIP ，观察召回率。')
  await write('分批实验', 'mentor', '仅请导师确认 [[基线对照]] 的批次选择。')
  await write('未验证猜想', 'private', '私人假设，不发送。')
  await s.reload()
  await nav(s, '知识图谱')
  assert.equal(await s.locator('.network circle').count(), 6)
  await shot(s, 'portal-graph')
  await nav(s, '我的周报')
  await button(s, '发布预览')
  await button(dialog, '确认发布周报')
  await dialog.waitFor({ state: 'hidden' })
  const t = await login(teacher, 'teacher')
  await t.locator('.read-report').getByText('分批实验').waitFor()
  assert.doesNotMatch(JSON.stringify(await state(t, teacher)), /未验证猜想/)
  await t.getByLabel('导师反馈', { exact: true }).fill('请补充三次重复实验。')
  await button(t, '保存反馈')
  await t.getByText('请补充三次重复实验。', { exact: true }).waitFor()
  await button(t, '记录日历')
  await t.locator('.heat').waitFor()
  assert.equal(await t.locator('.entry').count(), 2)
  await shot(t, 'portal-calendar')
  await nav(s, '退出登录')
  await s.getByLabel('账号', { exact: true }).fill('master01')
  await s.getByLabel('密码', { exact: true }).fill(passwords.master01)
  await button(s, '登录')
  await nav(s, '我的周报')
  await s.locator('main details summary').first().click()
  assert.match(await s.locator('.teacher-note').innerText(), /请补充三次/)
  await shot(s, 'portal-feedback')
  const peer = JSON.stringify(await state(other, student))
  assert.match(peer, /基线对照/)
  assert.doesNotMatch(peer, /未验证猜想|分批实验|请补充三次/)
  assert.doesNotMatch(JSON.stringify(await state(a, admin)), /基线对照|请补充三次/)
  await other.reload()
  await nav(other, '实验室成员')
  await other.locator('.row').filter({ hasText: '林知夏' }).click()
  assert.equal(await other.locator('.heat').count(), 0)
  await nav(s, '科研助手')
  await button(s, '生成结果')
  await s.locator('.ai-result').waitFor()
  await s.locator('aside .account').click()
  await dialog.getByLabel('姓名').fill('林知夏同学')
  await dialog
    .locator('input[type=file]')
    .setInputFiles({ name: 'avatar.png', mimeType: 'image/png', buffer: await s.screenshot() })
  await dialog.locator('img[alt=新头像]').waitFor()
  await button(dialog, '保存资料')
  await s.locator('aside .account').getByText('林知夏同学').waitFor()
  await s.setViewportSize({ width: 390, height: 650 })
  await s.getByTitle('切换侧栏').click()
  await s.locator('.account').click()
  const close = dialog.getByLabel('关闭')
  const top = (await close.boundingBox()).y
  await dialog.evaluate((el) => (el.scrollTop = 500))
  assert.equal((await close.boundingBox()).y, top)
  assert.match((await (await request(s, student)).json()).users[2].avatar, /^data:image/)
  const record = (await state(s, student)).entries.find((e) => e.access === 'lab')
  assert.equal((await request(p, student, 'entry', { entry: record })).status, 403)
  assert.equal(
    (await request(s, student, 'entry', { entry: { ...record, access: 'private' } })).status,
    200,
  )
  assert.doesNotMatch(JSON.stringify(await state(p, student)), /基线对照/)
  assert.equal((await request(a, admin, 'reset', { id: 4 })).status, 200)
  assert.equal((await request(p, student)).status, 401)
  assert.deepEqual(errors, [])
  console.log('三端登录、管理员签发、硕博邀请、HTTP 写入、日历授权、批阅回传、图谱和模型路由通过')
} finally {
  await browser.close()
  servers.forEach((s) => s.close())
  db.close()
  await rm(dir, { recursive: true, force: true })
}
