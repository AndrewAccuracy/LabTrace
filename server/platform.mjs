/** 三个独立 HTTP 入口，共用账户、业务数据库和模型额度。入口角色与会话角色必须一致。 */
import { createServer } from 'node:http'
import { randomBytes } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { Failure } from './config.mjs'
import { database, user, verify, check, passwordFor, addUser } from './accounts.mjs'
import { workspace, change } from './workspace.mjs'
import { models } from './platform-ai.mjs'
import { readJSON } from './gateway.mjs'

export function platform(dir, env = {}, send) {
  const db = database(dir),
    ai = models(db, env, send)
  const sessions = new Map(),
    attempts = new Map()
  let revision = 1
  function invalidate(id) {
    for (const [key, s] of sessions) if (s.id === id) sessions.delete(key)
  }
  function login(b, role, ip) {
    const key = ip + role
    const now = Date.now()
    const failures = (attempts.get(key) || []).filter((t) => now - t < 60000)
    check(failures.length < 12, '尝试过多，请稍后再试', 429)
    failures.push(now)
    attempts.set(key, failures)
    const account = db
      .prepare('SELECT * FROM users WHERE username=? AND role=?')
      .get(String(b.username), role)
    check(
      verify(b.password, account?.secret ?? user(db, 0).secret) && account,
      '账号、密码或登录入口不正确',
      401,
    )
    attempts.delete(key)
    for (const [k, v] of sessions) if (v.until < now) sessions.delete(k)
    const token = randomBytes(32).toString('hex')
    sessions.set(token, { id: account.id, role, until: now + 8 * 3600000 })
    return { token }
  }
  function action(me, op, b) {
    if (op === 'password') {
      check(verify(b.old, me.secret), '原密码不正确')
      passwordFor(db, me, b.password)
      invalidate(me.id)
      return
    }
    if (op === 'create' || op === 'reset' || op === 'mentor') {
      check(me.role === 'admin')
      if (op === 'create') return addUser(db, b)
      check(Number.isInteger(b.id))
      const target = user(db, b.id)
      check(target && target.role !== 'admin')
      if (op === 'reset') {
        invalidate(target.id)
        return passwordFor(db, target)
      }
      check(
        target.role === 'student' &&
          Number.isInteger(b.mentor) &&
          user(db, b.mentor)?.role === 'teacher',
      )
      db.prepare('UPDATE users SET mentor=? WHERE id=?').run(b.mentor, b.id)
      return
    }
    change(db, me, op, b)
  }
  function portal(role) {
    return createServer(async (req, res) => {
      res.setHeader('Cache-Control', 'no-store')
      res.setHeader('X-Frame-Options', 'DENY')
      res.setHeader('X-Content-Type-Options', 'nosniff')
      res.setHeader('Referrer-Policy', 'no-referrer')
      const json = (value, status = 200) => {
        res.writeHead(status, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify(value))
      }
      try {
        const path = req.url.split('?')[0]
        if (req.method === 'GET' && ['/', '/index.html'].includes(path)) {
          const html = readFileSync(new URL('../dist/index.html', import.meta.url), 'utf8')
          res.writeHead(200, { 'Content-Type': 'text/html;charset=utf-8' })
          return res.end(html.replace('<head>', '<head><meta name="lab-role" content="' + role + '">'))
        }
        check(path.startsWith('/api/'), '未找到页面', 404)
        check(
          !req.headers.origin ||
            ['http://', 'https://'].some((schema) => req.headers.origin === schema + req.headers.host),
        )
        const op = path.slice(5)
        const b = req.method === 'POST' ? await readJSON(req, 500000) : {}
        check(b && typeof b === 'object')
        if (op === 'login') return json(login(b, role, req.socket.remoteAddress))
        const token = req.headers.authorization?.match(/^Bearer (\w+)$/)?.[1]
        const session = sessions.get(token)
        check(session?.role === role && session.until > Date.now(), '请重新登录', 401)
        const me = user(db, session.id)
        check(me.role === role)
        if (op === 'logout') {
          sessions.delete(token)
          return json({})
        }
        if (op === 'state') return json({ ...workspace(db, me), revision })
        if (op === 'revision') return json({ revision })
        if (op === 'ai/status' || (req.method === 'POST' && op.startsWith('ai/')))
          return json(await ai(me, op.slice(3), b))
        check(req.method === 'POST')
        db.exec('BEGIN IMMEDIATE')
        let credentials
        try {
          credentials = action(me, op, b)
          db.exec('COMMIT')
          revision++
        } catch (e) {
          db.exec('ROLLBACK')
          throw e
        }
        return json({ credentials, revision })
      } catch (e) {
        if (!(e instanceof Failure)) console.error('服务异常', e.code || e.name)
        json(
          { error: e instanceof Failure ? e.message : '请求失败，请检查输入或数据库' },
          e instanceof Failure ? e.status : 500,
        )
      }
    })
  }
  return { db, servers: ['student', 'teacher', 'admin'].map(portal) }
}
