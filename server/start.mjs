/** npm run ai 启动本机助手。管理码仅用于更新模型配置，不提供多人身份认证。 */
import { randomBytes } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import { initialConfig } from './config.mjs'
import { gateway } from './gateway.mjs'

const port = Number(process.env.AI_PORT || 4178)
const adminCode = process.env.AI_ADMIN_CODE || randomBytes(12).toString('hex')
mkdirSync('.labtrace', { recursive: true, mode: 0o700 })
const server = gateway({
  config: initialConfig(process.env),
  adminCode,
  ledger: '.labtrace/usage.jsonl',
})
server.listen(port, '127.0.0.1', () => {
  console.log('LabTrace · 本机科研助手 http://127.0.0.1:' + port)
  console.log('本次模型配置管理码（仅供本机操作者使用）', adminCode)
})
