/* 读者视图。搜索、项目、个人档案共享已过滤的 all，周报广场只用 feed。 */
import { computed, ref } from 'vue'
import { defineStore, storeToRefs } from 'pinia'
import { role, self } from './session'
import { timeline, publicReports } from '../domain'
import { useWorkspace, byNewest } from './workspace'
import { useShell } from './shell'
export const useReading = defineStore('reading', () => {
  const { db } = storeToRefs(useWorkspace())
  const { viewer, member } = storeToRefs(useShell())
  const { show } = useShell()
  const all = computed(() =>
    role === 'teacher' && viewer.value === 'mentor'
      ? db.value.reports
          .filter((r) => r.author !== self)
          .flatMap((r) => r.entries)
          .sort(byNewest)
      : timeline(db.value, viewer.value).sort(byNewest),
  )
  const archive = computed(() => all.value.filter((e) => e.author === member.value))

  const feed = computed(() =>
    publicReports(db.value, 'lab').sort(
      (a, b) => b.monday.localeCompare(a.monday) || Date.parse(b.published) - Date.parse(a.published),
    ),
  )
  const report = computed(() => feed.value.find((r) => r.entries.some((e) => e.id === selected.value)))
  const selected = ref('')
  function readReport(id: string) {
    selected.value = id
    show('实验室周报')
  }

  const calendarDate = ref('')
  function openDate(s: string) {
    calendarDate.value = s
    show('当日记录')
  }

  return { all, archive, feed, report, selected, readReport, calendarDate, openDate }
})
