/** 工作区持久化。多人版写入专用接口，离线版保留原有本地存档。 */
import { computed, ref, watch, onScopeDispose } from 'vue'
import { defineStore } from 'pinia'
import { iso, people, type State } from '../domain'
import { repository } from '../storage/local'
import { seed } from '../storage/seed'
import { api, online, initial, loadState, revision, role, fault } from './session'
export const useWorkspace = defineStore('workspace', () => {
  const today = iso(new Date())
  const warning = ref('')
  function load(): State {
    if (online) return initial!
    try {
      return repository.load(today)
    } catch {
      warning.value = '无法读取本地数据，已进入临时预览。'
      return seed(today)
    }
  }
  const db = ref(load())
  const temporary = !!warning.value
  const pending = ref(false)
  const own = computed(() => db.value.entries.slice().sort(byNewest))
  function roleInfo(i: number) {
    if (online) return people[i][1]
    const [topic, role] = people[i][1].split(' · ')
    const identity = db.value.admin.roles[i]
    return topic + ' · ' + (identity === '学生' && role.endsWith('生') ? role : identity)
  }
  async function refresh() {
    const next = await loadState()
    if (next) {
      next.reviewDrafts = db.value.reviewDrafts
      if (JSON.stringify(db.value) !== JSON.stringify(next)) db.value = next
    }
  }
  async function commit(op: string, body: unknown) {
    if (pending.value) return false
    pending.value = true
    fault.value = ''
    try {
      await api(op, body)
      await refresh()
      warning.value = ''
      return true
    } catch (e) {
      fault.value = warning.value = (e as Error).message
      return false
    } finally {
      pending.value = false
    }
  }
  if (!online)
    watch(
      db,
      () => {
        if (temporary) return
        try {
          repository.save(db.value)
          warning.value = ''
        } catch {
          warning.value = '本地存储不可用，请导出记录。'
        }
      },
      { deep: true },
    )
  else {
    let syncing = false
    const poll = async () => {
      if (
        pending.value ||
        syncing ||
        document.hidden ||
        document.querySelector('dialog[open]') ||
        document.activeElement?.matches('textarea,input,select')
      )
        return
      syncing = true
      try {
        const info = await api<{ revision: number }>('revision')
        if (info.revision !== revision && !pending.value) await refresh()
      } catch {
        warning.value = '暂时无法同步，请检查服务连接。'
      } finally {
        syncing = false
      }
    }
    const timer = window.setInterval(poll, 4000)
    window.addEventListener('focus', poll)
    onScopeDispose(() => {
      clearInterval(timer)
      window.removeEventListener('focus', poll)
    })
    if (role !== 'admin')
      watch(
        () => JSON.stringify([db.value.readme, db.value.mode]),
        () => {
          void api('preferences', { readme: db.value.readme, mode: db.value.mode }).catch(
            (e) => (warning.value = e.message),
          )
        },
      )
  }
  return { db, today, warning, own, roleInfo, pending, commit, refresh }
})
export const byNewest = (a: { day: string; time: string }, b: { day: string; time: string }) =>
  (b.day + b.time).localeCompare(a.day + a.time)
