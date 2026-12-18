/* 按周组织记录。review 打开预览，publish 保存独立快照，后续编辑不会改写该版本。 */
import { computed, ref } from 'vue'
import { defineStore, storeToRefs } from 'pinia'
import { draft, latest, snapshot, start, visible, week, type Viewer } from '../domain'
import { useWorkspace } from './workspace'
import { self, online } from './session'
import { useShell } from './shell'
export const useWeek = defineStore('week', () => {
  const { db, own } = storeToRefs(useWorkspace())
  const { date } = storeToRefs(useShell())
  const { close, notify, show } = useShell()
  const dates = computed(() => week(date.value))
  const preview = ref<Exclude<Viewer, 'self'>>('lab')
  const weekRows = computed(() => draft(own.value, date.value, self))
  const dayRows = (s: string) => weekRows.value.filter((e) => e.day === s)
  const shared = computed(() => visible(weekRows.value, 'mentor'))
  const reportRows = computed(() => visible(weekRows.value, preview.value).reverse())
  const history = computed(() => latest(db.value.reports).filter((r) => r.author === self))

  const range = computed(
    () => dates.value[0].slice(5).replace('-', '.') + ' – ' + dates.value[6].slice(5).replace('-', '.'),
  )

  async function publish() {
    if (online) {
      const week = start(date.value)
      const entries = db.value.entries.filter((e) => start(e.day) === week && e.access !== 'private')
      if (
        await useWorkspace().commit('publish', {
          week,
          entries,
          summary: db.value.summaries[week] || '',
          plan: db.value.plans[week] || '',
        })
      ) {
        close()
        notify('周报已发布')
      }
      return
    }
    db.value.reports.push({
      ...snapshot(weekRows.value.slice().reverse(), date.value),
      recipient: db.value.admin.mentors[0],
      summary: db.value.summaries[start(date.value)],
      plan: db.value.plans[start(date.value)],
    })
    close()
    notify('周报已在本地模拟发布')
  }
  function review() {
    preview.value = shared.value.some((e) => e.access === 'lab') ? 'lab' : 'mentor'
    show('发布预览')
  }

  return { dates, preview, weekRows, dayRows, shared, reportRows, history, range, publish, review }
})
