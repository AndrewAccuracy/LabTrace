/** 共享工作区。应用启动时调用 useWorkspace，组件通过 storeToRefs 订阅 db 和存储警告。 */
import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { iso, people, type State } from '../domain'
import { repository } from '../storage/local'
import { seed } from '../storage/seed'

export const useWorkspace = defineStore('workspace', () => {
  const today = iso(new Date())
  const warning = ref('')
  function load(): State {
    try {
      return repository.load(today)
    } catch {
      warning.value = '无法读取本地数据，已进入临时预览。'
      return seed(today)
    }
  }
  const db = ref(load())
  // 载入失败时禁止将示例写回，保留原始存档供用户恢复。
  const temporary = !!warning.value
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
  const own = computed(() => db.value.entries.slice().sort(byNewest))
  function roleInfo(i: number) {
    const [topic, role] = people[i][1].split(' · ')
    const identity = db.value.admin.roles[i]
    return topic + ' · ' + (identity === '学生' && role.endsWith('生') ? role : identity)
  }
  return { db, warning, today, own, roleInfo }
})

export const byNewest = (a: { day: string; time: string }, b: { day: string; time: string }) =>
  (b.day + b.time).localeCompare(a.day + a.time)
