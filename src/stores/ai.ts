/** 混合助手的界面入口、服务状态和月度用量。密钥只随配置表单提交，不进入 Pinia 和本地存档。 */
import { authorization, online, api as requestServer } from './session'
import { defineStore } from 'pinia'
import { ref } from 'vue'
import { useShell } from './shell'
import { useWorkspace } from './workspace'
import type { Route, Task, RequestData } from '../features/ai/catalog'

export type Endpoint = { base: string; model: string; hasKey: boolean }
export type Config = {
  enabled: boolean
  revision: string
  local: Endpoint
  cloud: Endpoint
  lab: number
  individual: number
  priceIn: number
  priceOut: number
}
export type Usage = {
  actor: number
  task: Task
  route: Route
  model: string
  input: number
  output: number
  estimated: boolean
  cost: number
  month: string
}
export type Reply = { text: string; usage?: Usage }
type Status = { config: Config; usage: Usage[] }

async function api<T>(method: string, payload?: unknown): Promise<T> {
  const r = await fetch(
    '/api/ai/' + method,
    payload
      ? {
          method: 'POST',
          headers: { ...authorization(), 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      : { cache: 'no-store', headers: authorization() },
  )
  if (!r.headers.get('Content-Type')?.includes('application/json'))
    throw new Error('请通过 npm run ai 打开本机服务')
  const json = await r.json()
  if (!r.ok) throw new Error(json.error || '请检查本机服务')
  return json
}
export const useAI = defineStore('ai', () => {
  const shell = useShell(),
    workspace = useWorkspace()
  const entry = ref({ task: 'week' as Task, date: shell.date, teacher: 3, student: -1, record: '' })
  function open(task: Task = 'week', overrides: Partial<typeof entry.value> = {}) {
    entry.value = { task, date: shell.date, teacher: 3, student: -1, record: '', ...overrides }
    shell.go('科研助手')
  }
  const config = ref<Config>()
  const usage = ref<Usage[]>([])
  function load(status: Status) {
    config.value = status.config
    usage.value = status.usage
  }
  async function refresh() {
    if (!/^https?:$/.test(location.protocol)) return
    try {
      load(await api<Status>('status'))
    } catch {
      config.value = undefined
    }
  }
  async function saveConfig(payload: unknown) {
    load(await api<Status>('config', payload))
  }
  async function generate(request: RequestData, route: Route, confirmed: boolean) {
    const revision = config.value?.revision
    if (!revision) throw new Error('请先启动本机服务')
    const reply = await api<Reply>('generate', { ...request, revision, route, confirmed })
    if (reply.usage) usage.value.push(reply.usage)
    return reply
  }
  function appendWeek(day: string, text: string) {
    const summaries = workspace.db.summaries
    summaries[day] = [summaries[day], text].filter(Boolean).join('\n\n')
    if (online)
      void requestServer('draft', {
        week: day,
        summary: summaries[day],
        plan: workspace.db.plans[day] || '',
      }).catch((e) => (workspace.warning = e.message))
    shell.date = day
    shell.go('我的周报')
    shell.notify('已追加到周总结草稿，请核对后再发布')
  }
  void refresh()
  return { entry, open, config, usage, refresh, saveConfig, generate, appendWeek }
})
