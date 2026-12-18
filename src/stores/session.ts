/** 服务版按端口注入角色，登录后才挂载工作区。离线文件不读取任何服务器会话。 */
import { ref } from 'vue'
import { people, type State } from '../domain'
export const role = document.querySelector<HTMLMetaElement>('meta[name="lab-role"]')?.content || ''
export const online = !!role
export const portal = (
  { admin: '实验室管理端', student: '学生端', teacher: '教师端' } as Record<string, string>
)[role]
export type Account = {
  id: number
  name: string
  role: string
  avatar: string
  degree: string
  mentor: number
  username: string
  mode: State['mode']
}
type Data = { state: State; users: Account[]; revision: number }
export const accounts = ref<Account[]>([])
export const fault = ref('')
export let self = 0
export let initial: State | undefined
export let revision = 0
const key = 'labtrace-session'
export const authorization = () =>
  online ? { Authorization: 'Bearer ' + sessionStorage.getItem(key) } : ({} as Record<string, string>)
export async function api<T = unknown>(op: string, body?: unknown): Promise<T> {
  const r = await fetch('/api/' + op, {
    method: body ? 'POST' : 'GET',
    headers: { ...authorization(), 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
    cache: 'no-store',
  })
  if (r.status === 401 && op !== 'login') {
    sessionStorage.removeItem(key)
    if (initial) {
      sessionStorage.removeItem('drafts-' + self)
      location.reload()
    }
  }
  const data = await r.json()
  if (!r.ok) throw Error(data.error || '请求未成功')
  return data
}
export async function loadState() {
  const data = await api<Data>('state')
  if (data.revision < revision) return
  self = data.state.self!
  accounts.value = data.users
  people.splice(
    0,
    people.length,
    ...data.users.map((u) => [
      u.name,
      u.degree ? u.degree + '研究生' : u.role === 'admin' ? '管理员' : '指导老师',
    ]),
  )
  revision = data.revision
  initial = data.state
  return data.state
}
export async function enter(username?: string, password?: string) {
  if (username) {
    const { token } = await api<{ token: string }>('login', { username, password })
    sessionStorage.setItem(key, token)
  }
  if (!sessionStorage.getItem(key)) return false
  await loadState()
  return true
}
export async function logout() {
  try {
    await api('logout', {})
  } finally {
    sessionStorage.removeItem(key)
    sessionStorage.removeItem('drafts-' + self)
    location.replace(location.pathname)
  }
}
export function identifier() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (x) =>
    x.toString(16).padStart(2, '0'),
  ).join('')
}
