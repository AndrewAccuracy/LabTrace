/* 记录编辑与暂存。edit 打开副本，save 写入记录，discard 仅丢弃当前编辑草稿。 */
import { ref, watch } from 'vue'
import { defineStore, storeToRefs } from 'pinia'
import { replaceEntry, type Entry } from '../domain'
import { online, self, identifier } from './session'
import { repository, type Drafts } from '../storage/local'
import { useWorkspace } from './workspace'
import { useShell } from './shell'
export const useEditor = defineStore('editor', () => {
  const { db, warning } = storeToRefs(useWorkspace())
  const { date, project, viewer, modal } = storeToRefs(useShell())
  const { close, notify, show } = useShell()
  const pending = ref<Drafts>({})
  let draftsReadable = true
  try {
    pending.value = online
      ? JSON.parse(sessionStorage.getItem('drafts-' + self) || '{}')
      : repository.loadDrafts()
  } catch {
    draftsReadable = false
    notify('无法读取本地草稿')
  }
  const editing = ref<Entry>(),
    textTags = ref(''),
    rendered = ref(false),
    readOnly = ref(false)
  const draftKey = ref(''),
    initial = ref('')
  function persistDraft() {
    // 读取失败时保留原存储中的内容，避免空草稿集合覆盖旧草稿。
    if (!draftsReadable) return notify('草稿只在本页暂存，请先复制正文')
    try {
      if (online) sessionStorage.setItem('drafts-' + self, JSON.stringify(pending.value))
      else repository.saveDrafts(pending.value)
    } catch {
      notify('暂时无法保存草稿，请先复制正文')
    }
  }
  function buffer() {
    if (!editing.value || readOnly.value || !['编辑记录', '写记录'].includes(modal.value)) return
    const value = { row: editing.value, tags: textTags.value }
    if (JSON.stringify(value) === initial.value) delete pending.value[draftKey.value]
    else pending.value[draftKey.value] = JSON.parse(JSON.stringify(value))
    persistDraft()
  }
  watch([editing, textTags], buffer, { deep: true })
  function discard() {
    delete pending.value[draftKey.value]
    persistDraft()
    close()
  }
  function edit(e?: Entry, day = date.value, locked = false) {
    const row: Entry = e || {
      id: identifier(),
      day,
      time: new Date().toTimeString().slice(0, 5),
      author: self,
      title: '',
      projects: project.value >= 0 ? [project.value] : [],
      tags: [],
      body: '',
      access: 'private',
      star: false,
    }
    rendered.value = readOnly.value = locked || row.author !== self || (!!e && viewer.value !== 'self')
    // 新记录按日期和入口项目区分，已保存的记录按稳定 ID 暂存。
    draftKey.value = e ? row.id : 'new:' + day + ':' + project.value
    const source = { row, tags: row.tags.join(' ') }
    initial.value = JSON.stringify(source)
    const data = readOnly.value ? source : (pending.value[draftKey.value] ?? source)
    editing.value = JSON.parse(JSON.stringify(data.row))
    textTags.value = data.tags
    show(readOnly.value ? '查看记录' : e ? '编辑记录' : '写记录')
  }
  async function save() {
    const e = editing.value
    if (readOnly.value || !e || !e.title.trim() || !e.body.trim() || !e.day) return
    e.tags = [...new Set(textTags.value.split(/[\s，,#]+/).filter(Boolean))]
    if (online) {
      if (!(await useWorkspace().commit('entry', { entry: e }))) return
    } else replaceEntry(db.value, e)
    date.value = e.day
    discard()
    notify(
      online
        ? '记录已保存至服务器'
        : warning.value
          ? '记录仅在本次页面内有效'
          : '记录已保存在当前浏览器',
    )
  }

  return { pending, editing, textTags, rendered, readOnly, draftKey, initial, edit, save, discard }
})
