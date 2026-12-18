/** SQLite 用户目录。首次初始化生成独立随机口令，正式库仅保留带盐派生值。 */
import { DatabaseSync } from 'node:sqlite'
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'
import { mkdirSync, writeFileSync } from 'node:fs'
import { Failure } from './config.mjs'

export function check(condition, message = '操作不允许', status = 403) {
  if (!condition) throw new Failure(message, status)
}
export function field(value, max, empty = false) {
  check(
    typeof value === 'string' && value.length <= max && (empty || value.trim()),
    '请检查输入内容与长度',
    400,
  )
  return value
}
const random = () => randomBytes(15).toString('base64url')
function hash(password, salt = random()) {
  return salt + ':' + scryptSync(password, salt, 64).toString('hex')
}
export function verify(password, stored) {
  const salt = stored.split(':')[0]
  return timingSafeEqual(Buffer.from(stored), Buffer.from(hash(field(password, 128), salt)))
}
export const roster = (db) =>
  db.prepare('SELECT id,username,name,role,degree,mentor,avatar,mode FROM users ORDER BY id').all()
export const user = (db, id) => db.prepare('SELECT * FROM users WHERE id=?').get(id)
export function addUser(db, { username, name, role, mentor = -1, degree = '' }, seed = false) {
  check(['student', 'teacher'].includes(role) || (seed && role === 'admin'))
  check(
    /^[A-Za-z0-9_-]{3,32}$/.test(field(username, 32)),
    '账号需为 3 至 32 位字母、数字、下划线或短横线',
    400,
  )
  check(!db.prepare('SELECT id FROM users WHERE username=?').get(username), '账号已存在', 409)
  if (role === 'student') {
    check(
      ['硕士', '博士'].includes(degree) &&
        Number.isInteger(mentor) &&
        user(db, mentor)?.role === 'teacher',
      '请选择学位和指导教师',
      400,
    )
  } else {
    degree = ''
    mentor = -1
  }
  const password = random()
  db.prepare('INSERT INTO users(username,name,role,degree,mentor,secret) VALUES(?,?,?,?,?,?)').run(
    username,
    field(name, 32).trim(),
    role,
    degree,
    mentor,
    hash(password),
  )
  return { username, password, role }
}
export function passwordFor(db, account, password = random()) {
  check(
    typeof password === 'string' && password.length >= 10 && password.length <= 128,
    '密码需要 10 到 128 个字符',
    400,
  )
  db.prepare('UPDATE users SET secret=? WHERE id=?').run(hash(password), account.id)
  return { username: account.username, password }
}
export function database(dir) {
  mkdirSync(dir, { recursive: true, mode: 0o700 })
  const db = new DatabaseSync(dir + '/labtrace.sqlite')
  db.exec(
    'PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=3000;' +
      "CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,username TEXT UNIQUE COLLATE NOCASE,name TEXT,role TEXT,degree TEXT,mentor INTEGER,secret TEXT,avatar TEXT DEFAULT '',mode TEXT DEFAULT '单色',readme TEXT DEFAULT '');" +
      'CREATE TABLE IF NOT EXISTS entries(id TEXT PRIMARY KEY,author INTEGER REFERENCES users(id),data TEXT);' +
      'CREATE TABLE IF NOT EXISTS reports(version TEXT PRIMARY KEY,author INTEGER REFERENCES users(id),data TEXT);' +
      'CREATE TABLE IF NOT EXISTS feedback(id TEXT PRIMARY KEY,author INTEGER,teacher INTEGER,data TEXT);' +
      'CREATE TABLE IF NOT EXISTS projects(id INTEGER PRIMARY KEY,owner INTEGER,data TEXT);' +
      'CREATE TABLE IF NOT EXISTS drafts(author INTEGER,week TEXT,summary TEXT,plan TEXT,PRIMARY KEY(author,week));' +
      'CREATE TABLE IF NOT EXISTS usage(data TEXT);',
  )
  if (!roster(db).length) {
    db.exec('BEGIN IMMEDIATE')
    try {
      // 第一个用户从 0 编号，目录只追加，成员主键保持稳定。
      db.prepare(
        'INSERT INTO users(id,username,name,role,degree,mentor,secret) VALUES(0,?,?,?,?,?,?)',
      ).run('admin', '实验室管理员', 'admin', '', -1, hash(random()))
      const credentials = [
        passwordFor(db, user(db, 0)),
        addUser(db, { username: 'teacher', name: '周明远', role: 'teacher' }),
        ...[
          ['master01', '林知夏', '硕士'],
          ['master02', '苏禾', '硕士'],
          ['phd01', '陈屿', '博士'],
        ].map(([username, name, degree]) =>
          addUser(db, { username, name, degree, role: 'student', mentor: 1 }),
        ),
      ]
      writeFileSync(
        dir + '/initial-accounts.txt',
        credentials.map((c) => c.username + '\t' + c.password).join('\n') + '\n',
        { mode: 0o600, flag: 'wx' },
      )
      db.exec('COMMIT')
    } catch (e) {
      db.exec('ROLLBACK')
      throw e
    }
  }
  return db
}
