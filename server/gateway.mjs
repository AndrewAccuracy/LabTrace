/** 单用户回环网关。服务静态原型与同源 API，持久化的用量文件只含计量元数据。 */
import { createServer } from 'node:http'
import { readFileSync, appendFileSync } from 'node:fs'
import { configure, describe, Failure } from './config.mjs'
import { infer, monthOf } from './inference.mjs'

export async function readJSON(req, max = 100000) {
  if (req.headers['content-type'] !== 'application/json') throw new Failure('需要 JSON 请求')
  let size = 0
  const chunks = []
  for await (const chunk of req) {
    size += chunk.length
    if (size > max) throw new Failure('请求过大，请减少材料')
    chunks.push(chunk)
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString())
  } catch {
    throw new Failure('请求格式有误')
  }
}
export function gateway({ config, adminCode, ledger, send }) {
  let rows = []
  try {
    rows = readFileSync(ledger, 'utf8')
      .split('\n')
      .filter(Boolean)
      .map((line) => JSON.parse(line))
  } catch (e) {
    if (e.code !== 'ENOENT') throw e
  }
  const monthly = () => rows.filter((r) => r.month === monthOf())
  const status = () => ({ config: describe(config), usage: monthly() })
  let busy = false
  const server = createServer(async (req, res) => {
    const json = (data, code = 200) => {
      res.writeHead(code, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify(data))
    }
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('X-Frame-Options', 'DENY')
    res.setHeader('Referrer-Policy', 'no-referrer')
    try {
      const port = server.address().port
      if (
        !['127.0.0.1:' + port, 'localhost:' + port].includes(req.headers.host) ||
        (req.method === 'POST' && req.headers.origin !== 'http://' + req.headers.host)
      )
        throw new Failure('请通过本机服务访问', 403)
      const path = req.url.split('?')[0]
      if (req.method === 'GET' && ['/', '/index.html'].includes(path)) {
        const html = readFileSync(new URL('../dist/index.html', import.meta.url))
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
        res.end(html)
        return
      }
      if (req.method === 'GET' && path === '/api/ai/status') return json(status())
      if (req.method !== 'POST') throw new Failure('没有此页面', 404)
      const body = await readJSON(req)
      if (!body || typeof body !== 'object') throw new Failure('请求格式有误')
      if (busy) throw new Failure('有任务正在执行，请稍后再试', 429)
      if (path === '/api/ai/config') {
        if (!adminCode || body.adminCode !== adminCode)
          throw new Failure('请核对启动终端中的管理码', 403)
        if (body.config?.revision !== config.revision)
          throw new Failure('配置已变更，请刷新页面后重新设置', 409)
        config = configure(body.config, config)
        return json(status())
      }
      if (path !== '/api/ai/generate') throw new Failure('没有此接口', 404)
      busy = true
      try {
        const result = await infer(config, body, monthly(), send)
        appendFileSync(ledger, JSON.stringify(result.usage) + '\n', { mode: 0o600 })
        rows.push(result.usage)
        json(result)
      } finally {
        busy = false
      }
    } catch (e) {
      json(
        { error: e instanceof Failure ? e.message : '服务异常，请检查本机配置或用量文件' },
        e instanceof Failure ? e.status : 500,
      )
    }
  })
  return server
}
