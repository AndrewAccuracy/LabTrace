/** 页面与弹窗状态。通过 go、toDay、toProject 或 profile 导航，show 打开对话框。 */
import { computed, ref, watch, onScopeDispose } from 'vue'
import { defineStore } from 'pinia'
import { repository } from '../storage/local'
import { useWorkspace } from './workspace'
import type { Viewer } from '../domain'

export type Page =
  | '工作台'
  | '我的记录'
  | '我的周报'
  | '成长档案'
  | '项目空间'
  | '周报广场'
  | '实验室成员'
  | '教师工作台'
  | '实验室管理'
type Modal =
  | '个人设置'
  | '编辑 README'
  | '搜索'
  | '当日记录'
  | '新建项目'
  | '实验室周报'
  | '发布预览'
  | '编辑记录'
  | '写记录'
  | '查看记录'
const deskRoutes: Partial<Record<string, Page>> = { '#admin': '实验室管理', '#teacher': '教师工作台' }
export const useShell = defineStore('shell', () => {
  const workspace = useWorkspace()
  const page = ref<Page>(deskRoutes[location.hash] ?? '工作台')
  const menu = ref(false),
    dark = ref(false),
    journal = ref(true)
  const date = ref(workspace.today),
    project = ref(-1),
    member = ref(0),
    viewer = ref<Viewer>('self')
  const desk = computed(() => page.value === '教师工作台' || page.value === '实验室管理')
  const home = computed(() => page.value === '工作台')
  const weeklyIssue = computed(() => journal.value && page.value === '我的周报')
  const issue = computed(() => (journal.value && home.value) || weeklyIssue.value)
  const title = computed(() => workspace.db.projects[project.value]?.name || page.value)
  const modal = ref<Modal | ''>(''),
    notice = ref('')
  let timer: number
  function notify(text: string) {
    notice.value = text
    clearTimeout(timer)
    timer = window.setTimeout(() => (notice.value = ''), 2600)
  }
  onScopeDispose(() => clearTimeout(timer))
  try {
    journal.value = repository.loadLayout()
  } catch {
    notify('本次外观设置仅在当前页面有效')
  }
  watch(journal, (enabled) => {
    try {
      repository.saveLayout(enabled)
    } catch {
      notify('本次外观设置仅在当前页面有效')
    }
  })
  function show(name: Modal) {
    notice.value = ''
    if (window.innerWidth <= 1010) menu.value = false
    modal.value = name
  }
  function close() {
    modal.value = ''
  }
  function go(name: Page) {
    close()
    // 两个工作区可以用文件链接直达。其他页面沿用单文件应用的无路径导航。
    const hash = Object.keys(deskRoutes).find((k) => deskRoutes[k] === name) ?? ''
    if (location.hash !== hash && (hash || deskRoutes[location.hash])) {
      window.history.replaceState(null, '', location.href.split('#')[0] + hash)
    }
    page.value = name
    menu.value = false
    project.value = -1
    member.value = 0
    viewer.value = 'self'
    window.scrollTo(0, 0)
  }
  function toProject(i: number) {
    go('项目空间')
    project.value = i
  }
  function profile(i: number) {
    go('成长档案')
    member.value = i
    if (i) viewer.value = 'lab'
  }
  function toDay(s: string) {
    go('我的记录')
    date.value = s
  }
  function routeChanged() {
    go(deskRoutes[location.hash] ?? '工作台')
  }
  return {
    page,
    menu,
    dark,
    journal,
    date,
    project,
    member,
    viewer,
    desk,
    home,
    weeklyIssue,
    issue,
    title,
    modal,
    notice,
    notify,
    show,
    close,
    go,
    toProject,
    profile,
    toDay,
    routeChanged,
  }
})
