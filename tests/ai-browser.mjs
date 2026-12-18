/** 在临时目录运行与本机相同的网关，仅用替身响应模型请求，验证端到端流程。 */
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { initialConfig } from '../server/config.mjs'
import { gateway } from '../server/gateway.mjs'

const root = await mkdtemp(tmpdir() + '/labtrace-')
const ledger = root + '/usage'
const requests = []
const send = async (url, options) => {
  const body = JSON.parse(options.body)
  requests.push({ url, body })
  return {
    ok: true,
    json: async () => ({
      choices: [{ message: { content: '复现，检索 [1]' } }],
      usage: { prompt_tokens: 80, completion_tokens: 20 },
    }),
  }
}
const server = gateway({ config: initialConfig({}), adminCode: 'test-code', ledger, send })
await new Promise((r) => server.listen(0, '127.0.0.1', r))
const origin = 'http://127.0.0.1:' + server.address().port
const browser = await chromium.launch()
try {
  const errors = []
  const page = await browser.newPage({ viewport: { width: 1390, height: 900 } })
  page.setDefaultTimeout(4800)
  page.on('pageerror', (e) => errors.push(e.message))
  const button = (name) => page.getByRole('button', { name, exact: true })
  const click = async (name) => button(name).click()
  const label = (name) => page.getByLabel(name, { exact: true })
  const route = label('处理方式')
  const cloud = page.locator('.ai-run option[value=cloud]')
  const fits = async () =>
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await page.goto(origin + '/#admin')
  await click('模型配置')
  await label('本机管理码').fill('test-code')
  await label('服务地址').last().fill('https://mock.invalid/v1')
  await label('模型名称').last().fill('mock')
  await label('API Key').last().fill('test-key')
  await click('应用本次配置')
  await page.getByText(/配置已应用/).waitFor()
  await page.setViewportSize({ width: 390, height: 900 })
  await fits()

  await page.setViewportSize({ width: 1390, height: 900 })
  const status = await (await fetch(origin + '/api/ai/status')).text()
  assert.ok(!status.includes('test-key'))
  await click('周报广场')
  await click('实验室知识库')
  await page.locator('.ai-example').click()
  await route.selectOption('cloud')
  assert.ok(await button('生成结果').isDisabled())
  const check = page.getByLabel(/我已核对/)
  await check.check()
  await label('科研问题').fill('CLIP 的微调')
  assert.equal(await check.isChecked(), false)
  await check.check()
  await click('生成结果')
  await page.locator('.ai-result').waitFor()
  assert.equal(requests.length, 1)
  assert.equal(requests[0].url, 'https://mock.invalid/v1/chat/completions')
  assert.match(JSON.stringify(requests[0]), /梯度累积/)
  assert.doesNotMatch(JSON.stringify(requests[0]), /想和老师讨论|CLIP 模型对比实验/)
  assert.equal(await check.isChecked(), false)
  await click('[1]')
  assert.match(await page.locator('dialog').innerText(), /梯度累积/)
  await page.getByLabel('关闭').click()
  await click('教师助手')
  assert.ok(await cloud.isDisabled())
  await click('生成结果')
  await page.locator('.ai-result').waitFor()
  assert.match(JSON.stringify(requests[1]), /想和老师讨论/)
  await click('个人科研')
  await page.locator('.ai-tasks button').nth(2).click()
  await page.getByLabel('包含私密记录').check()
  await label('选择记录').selectOption({ index: 1 })
  assert.ok(await cloud.isDisabled())
  await click('生成结果')
  await click('打开编辑器核对')
  assert.match(await page.getByPlaceholder('标签，用空格分隔').inputValue(), /复现/)
  await click('丢弃草稿')
  await page.locator('.ai-tasks button').first().click()
  await click('生成结果')
  await click('追加到周总结草稿')
  assert.match(await label('本周总结').inputValue(), /复现/)
  await click('实验室管理')
  await click('AI 用量')
  assert.match(await page.locator('.usage-band').innerText(), /400/)
  assert.doesNotMatch(await readFile(ledger, 'utf8'), /复现|梯度|test-key|导师/)
  assert.doesNotMatch(await page.evaluate(() => JSON.stringify(localStorage)), /test-key|test-code/)
  await page.setViewportSize({ width: 390, height: 900 })
  await fits()
  await page.goto(origin + '/#ai')
  await page.locator('.ai-body').waitFor()
  await fits()
  await click('实验室知识库')
  await route.selectOption('offline')
  await page.locator('.ai-example').click()
  await click('整理摘录')
  assert.match(await page.locator('.ai-result').innerText(), /梯度累积/)
  await fits()
  assert.equal(requests.length, 4)
  assert.deepEqual(errors, [])
  console.log('混合接入、来源回看、按次确认、个人草稿和真实网关计量通过（模拟模型）')
} finally {
  await browser.close()
  server.close()
  await rm(root, { recursive: true, force: true })
}
