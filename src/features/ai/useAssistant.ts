/** 任务切换、材料选择与生成。输入变化使旧结果失效，防止把上一位学生的回复带入下一份材料。 */
import { online, self } from '../../stores/session'
import { computed, ref, watch, onScopeDispose } from 'vue'
import { useAI, type Reply } from '../../stores/ai'
import { useWorkspace } from '../../stores/workspace'

import { useEditor } from '../../stores/editor'
import { start, supervised } from '../../domain'
import {
  cloudAllowed,
  sections,
  sectionOf,
  singleEntry,
  type Section,
  type Task,
  type Route,
} from './catalog'
import { candidates, pack, selectSources } from './sources'
import { excerpts } from './excerpts'

export function useAssistant() {
  const ai = useAI(),
    workspace = useWorkspace(),
    editor = useEditor()
  const teachers = computed(() =>
    workspace.db.admin.roles.flatMap((r, i) => (r === '老师' && (!online || i === self) ? [i] : [])),
  )
  const task = ref<Task>(ai.entry.task)
  const area = computed(() => sectionOf(task.value))
  const date = ref(ai.entry.date)
  const teacher = ref(
    teachers.value.includes(ai.entry.teacher) ? ai.entry.teacher : (teachers.value[0] ?? -1),
  )
  const students = computed(() => supervised(workspace.db.admin, teacher.value))
  const student = ref(ai.entry.student)
  const question = ref(''),
    privateNotes = ref(false),
    record = ref(ai.entry.record)
  const omitted = ref<string[]>([])
  const route = ref<Route | 'offline'>('offline')
  const confirmed = ref(false),
    busy = ref(false),
    error = ref(''),
    reply = ref<Reply>()
  const available = computed(() =>
    !date.value ||
    (area.value === 'teacher' &&
      (teacher.value < 0 || (task.value === 'direction' && student.value < 0)))
      ? []
      : candidates(workspace.db, {
          task: task.value,
          date: date.value,
          teacher: teacher.value,
          student: student.value,
          question: question.value,
          privateNotes: privateNotes.value,
        }),
  )
  const single = computed(() => singleEntry(task.value))
  const current = computed(
    () => available.value.find((s) => s.id === record.value) ?? available.value[0],
  )
  const matches = computed(() =>
    selectSources(available.value, task.value, question.value, current.value?.id ?? ''),
  )
  const selected = computed(() => matches.value.filter((s) => !omitted.value.includes(s.id)))
  const sources = computed(() => pack(selected.value, task.value, question.value.trim()))
  const request = computed(() => ({
    actor: area.value === 'teacher' ? teacher.value : self,
    ids: sources.value.map((s) => s.id),
    date: date.value,
    task: task.value,
    question: question.value.trim(),
    documents: sources.value.map((s) => s.data),
  }))
  const allowCloud = computed(() => cloudAllowed(request.value))
  const ready = computed(() => ai.config?.enabled === true)
  const localOnly = computed(() => !allowCloud.value)
  const clipped = computed(() => single.value && sources.value.some((s) => s.data.body !== s.entry.body))
  const blocked = computed(
    () =>
      !sources.value.length ||
      clipped.value ||
      busy.value ||
      (route.value !== 'offline' && !ready.value) ||
      (route.value === 'cloud' && (!confirmed.value || !allowCloud.value || !ai.config?.cloud.base)),
  )
  let run = 0
  function invalidate() {
    run++
    reply.value = undefined
    confirmed.value = false
    error.value = ''
    busy.value = false
  }
  onScopeDispose(() => run++)
  watch([request, route, () => ai.config?.revision], invalidate, { flush: 'sync' })
  watch(
    ready,
    (enabled) => {
      route.value = enabled ? 'local' : 'offline'
    },
    { immediate: true },
  )
  watch(allowCloud, (allowed) => {
    if (!allowed && route.value === 'cloud') route.value = 'local'
  })
  watch([date, teacher, student, question, privateNotes, task], () => {
    omitted.value = []
  })
  watch(teacher, () => {
    student.value = task.value === 'direction' ? (students.value[0] ?? -1) : -1
  })
  function choose(next: Task) {
    omitted.value = []
    task.value = next
    question.value = ''
    record.value = ''
    privateNotes.value = false
    if (next === 'direction')
      student.value =
        students.value.find((id) => workspace.db.reports.some((r) => r.author === id)) ??
        students.value[0] ??
        -1
    else student.value = -1
    route.value = ready.value ? 'local' : 'offline'
  }
  function switchArea(name: Section) {
    choose(sections[name][0])
  }
  async function generate() {
    if (blocked.value) return
    const ticket = ++run
    busy.value = true
    reply.value = undefined
    error.value = ''
    try {
      const result =
        route.value === 'offline'
          ? { text: excerpts(request.value) }
          : await ai.generate(request.value, route.value, confirmed.value)
      if (ticket === run) reply.value = result
    } catch (e) {
      if (ticket === run) error.value = e instanceof Error ? e.message : '未能生成，请检查模型服务'
    } finally {
      if (ticket === run) {
        busy.value = false
        confirmed.value = false
      }
    }
  }
  function adopt() {
    if (!reply.value) return
    const text = reply.value.text
    if (task.value === 'week') {
      ai.appendWeek(start(date.value), text)
      return
    }
    const row = current.value?.entry
    if (!row || !single.value) return
    if (editor.pending[row.id]) {
      error.value = '这条记录已有未保存的草稿，请先处理草稿或复制结果。'
      return
    }
    editor.edit(row)
    if (!editor.editing || editor.readOnly) return
    if (task.value === 'tags') {
      const tags = text
        .split(/[，,、\s#]+/)
        .filter((t) => t && t.length <= 40)
        .slice(0, 8)
      editor.textTags = [...new Set([...row.tags, ...tags])].join(' ')
    } else editor.editing.body = text
  }
  return {
    task,
    area,
    date,
    teacher,
    teachers,
    student,
    students,
    question,
    privateNotes,
    record,
    route,
    confirmed,
    busy,
    error,
    reply,
    available,
    current,
    single,
    matches,
    sources,
    omitted,
    selected,
    ready,
    localOnly,
    blocked,
    clipped,
    choose,
    switchArea,
    generate,
    adopt,
  }
}
