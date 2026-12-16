<script setup lang="ts">
import { computed, ref, watch, onMounted, onUnmounted, nextTick } from 'vue'
import {
  LayoutGrid,
  BookOpenText,
  Files,
  Sprout,
  FolderKanban,
  Users,
  Newspaper,
  Settings2,
  PanelLeft,
  ChevronRight,
  ChevronLeft,
  ChevronsUpDown,
  Search,
  Moon,
  Sun,
  Plus,
  CalendarDays,
  ArrowRight,
  Activity,
  ShieldCheck,
  GraduationCap,
  PenLine,
  Star,
  X,
  Download,
  Send,
  Check,
  CalendarRange,
  Eye,
  FileText,
  FolderPlus,
  SlidersHorizontal,
  ArrowUpRight,
} from 'lucide-vue-next'
import Journal from './Journal.vue'
import fontLicense from './fonts/OFL.txt?raw'
import ProjectTimeline from './ProjectTimeline.vue'
import Admin from './Admin.vue'
import Teacher from './Teacher.vue'
import Avatar from './Avatar.vue'
import Landscape from './Landscape.vue'
import Calendar from './Calendar.vue'
import EntryRow from './EntryRow.vue'
import {
  week,
  weekNo,
  start,
  add,
  iso,
  seed,
  migrateState,
  feedbackFor,
  draft,
  visible,
  snapshot,
  publicReports,
  replaceEntry,
  latest,
  timeline,
  people,
  type State,
  type Viewer,
  type Entry,
} from './core'
import { views, modes, access, icon, color, days, dateLabel, md } from './ui'

const today = iso(new Date()),
  key = 'labtrace.demo.2'
const warning = ref('')
function load(): State {
  try {
    const saved = localStorage.getItem(key)
    if (saved) return migrateState(JSON.parse(saved))
  } catch {
    warning.value = '无法读取本地数据，已进入临时预览。'
  }
  return seed(today)
}
const db = ref(load())
const journal = ref(true)
try {
  journal.value = localStorage.getItem('labtrace.layout') !== 'classic'
} catch {}
watch(journal, (enabled) => {
  try {
    localStorage.setItem('labtrace.layout', enabled ? 'journal' : 'classic')
  } catch {
    notify('本次外观设置仅在当前页面有效')
  }
})
watch(
  db,
  () => {
    if (!warning.value)
      try {
        localStorage.setItem(key, JSON.stringify(db.value))
      } catch {
        warning.value = '本地存储不可用，请导出记录。'
      }
  },
  { deep: true },
)
const personal = [
  ['工作台', LayoutGrid],
  ['我的记录', BookOpenText],
  ['我的周报', Files],
  ['成长档案', Sprout],
] as const
const lab = [
  ['项目空间', FolderKanban],
  ['周报广场', Newspaper],
  ['实验室成员', Users],
] as const
const navigation = [
  ['个人空间', personal],
  ['实验室', lab],
] as const
const deskRoutes: Record<string, string> = { '#admin': '实验室管理', '#teacher': '教师工作台' }
const page = ref(deskRoutes[location.hash] ?? '工作台'),
  desk = computed(() => page.value === '教师工作台' || page.value === '实验室管理'),
  home = computed(() => page.value === '工作台'),
  weeklyIssue = computed(() => journal.value && page.value === '我的周报'),
  issue = computed(() => (journal.value && home.value) || weeklyIssue.value),
  menu = ref(false),
  dark = ref(false)
const date = ref(today),
  dates = computed(() => week(date.value)),
  project = ref(-1),
  member = ref(0)
const viewer = ref<Viewer>('self'),
  preview = ref<Viewer>('lab'),
  tab = ref('日视图'),
  milestones = ref(false)
const time = new Date().getHours(),
  greeting =
    time < 6 ? '夜深了' : time < 12 ? '上午好' : time < 14 ? '中午好' : time < 18 ? '下午好' : '晚上好'
const modal = ref(''),
  dialog = ref<HTMLDialogElement>(),
  query = ref(''),
  notice = ref('')
let timer: number
function notify(s: string) {
  notice.value = s
  clearTimeout(timer)
  timer = window.setTimeout(() => (notice.value = ''), 2600)
}
function show(s: string) {
  notice.value = ''
  if (window.innerWidth <= 1010) menu.value = false
  modal.value = s
  nextTick(() => {
    dialog.value?.showModal()
    dialog.value?.scrollTo(0, 0)
    dialog.value?.querySelector<HTMLInputElement>('[autofocus]')?.focus()
  })
}
function close() {
  dialog.value?.close()
  modal.value = ''
}
function go(s: string) {
  close()
  const address = Object.keys(deskRoutes).find((hash) => deskRoutes[hash] === s) ?? ''
  if (location.hash !== address && (address || deskRoutes[location.hash])) {
    window.history.replaceState(null, '', location.href.split('#')[0] + address)
  }
  page.value = s
  menu.value = false
  project.value = -1
  member.value = 0
  viewer.value = 'self'
  milestones.value = false
  tab.value = '日视图'
  window.scrollTo(0, 0)
}
function roleInfo(i: number) {
  const [topic, role] = people[i][1].split(' · ')
  const identity = db.value.admin.roles[i]
  return topic + ' · ' + (identity === '学生' && role.endsWith('生') ? role : identity)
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
onMounted(() => window.addEventListener('hashchange', routeChanged))
onUnmounted(() => window.removeEventListener('hashchange', routeChanged))
function search() {
  if (desk.value) return
  query.value = ''
  show('搜索')
}
function keyboard(e: KeyboardEvent) {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k' && !modal.value && !desk.value) {
    e.preventDefault()
    search()
  }
  if (e.key === 'Escape') menu.value = false
}
onMounted(() => window.addEventListener('keydown', keyboard))
onUnmounted(() => window.removeEventListener('keydown', keyboard))
const sorted = (rows: Entry[]) =>
  rows.slice().sort((a, b) => (b.day + b.time).localeCompare(a.day + a.time))
const own = computed(() => sorted(db.value.entries))
const weekRows = computed(() => draft(own.value, date.value))
const dayRows = (s: string) => weekRows.value.filter((e) => e.day === s)
const shared = computed(() => visible(weekRows.value, 'mentor'))
const reportRows = computed(() => visible(weekRows.value, preview.value).reverse())
const history = computed(() => latest(db.value.reports).filter((r) => r.author === 0))
const all = computed(() => sorted(timeline(db.value, viewer.value)))
const archive = computed(() => all.value.filter((e) => e.author === member.value))
const results = computed(() =>
  sorted(timeline(db.value, viewer.value)).filter((e) =>
    [
      e.title,
      e.body,
      ...e.tags,
      ...e.projects.map((i) => db.value.projects[i].name),
      people[e.author][0],
    ]
      .join(' ')
      .toLowerCase()
      .includes(query.value.trim().toLowerCase()),
  ),
)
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
const projectInfo = computed(() => db.value.projects[project.value])
const title = computed(() => projectInfo.value?.name || page.value)
const range = computed(
  () => dates.value[0].slice(5).replace('-', '.') + ' – ' + dates.value[6].slice(5).replace('-', '.'),
)
const pending = ref<Record<string, { row: Entry; tags: string }>>({})
const bufferKey = key + '.draft'
try {
  pending.value = JSON.parse(localStorage.getItem(bufferKey) || '{}')
} catch {}
const editing = ref<Entry>(),
  textTags = ref(''),
  rendered = ref(false),
  readOnly = ref(false),
  readme = ref('')
const draftKey = ref(''),
  initial = ref('')
function persistDraft() {
  try {
    localStorage.setItem(bufferKey, JSON.stringify(pending.value))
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
  const row = e || {
    id: crypto.randomUUID(),
    day,
    time: new Date().toTimeString().slice(0, 5),
    author: 0,
    title: '',
    projects: project.value >= 0 ? [project.value] : [],
    tags: [],
    body: '',
    access: 'private',
    star: false,
  }
  rendered.value = readOnly.value = locked || row.author !== 0 || (!!e && viewer.value !== 'self')
  draftKey.value = e ? row.id : 'new:' + day + ':' + project.value
  const source = { row, tags: row.tags.join(' ') }
  initial.value = JSON.stringify(source)
  const data = readOnly.value ? source : (pending.value[draftKey.value] ?? source)
  editing.value = JSON.parse(JSON.stringify(data.row))
  textTags.value = data.tags
  show(readOnly.value ? '查看记录' : e ? '编辑记录' : '写记录')
}
function save() {
  const e = editing.value!
  if (!e.title.trim() || !e.body.trim() || !e.day) return
  e.tags = [...new Set(textTags.value.split(/[\s，,#]+/).filter(Boolean))]
  replaceEntry(db.value, e)
  date.value = e.day
  discard()
  notify(warning.value ? '记录仅在本次页面内有效' : '记录已保存在当前浏览器')
}
function publish() {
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
function download() {
  const data = [
    '# Andrew · LabTrace',
    db.value.readme,
    ...own.value.map((e) =>
      [
        '## ' + e.day + ' ' + e.title,
        access[e.access] + ' · ' + e.projects.map((i) => db.value.projects[i].name).join('、'),
        e.tags.map((t) => '#' + t).join(' '),
        e.body,
      ].join('\n\n'),
    ),
  ]
  for (const monday of new Set([...Object.keys(db.value.summaries), ...Object.keys(db.value.plans)])) {
    data.push('## 周报 ' + monday, db.value.summaries[monday] || '', db.value.plans[monday] || '')
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([data.join('\n\n')], { type: 'text/markdown' }))
  a.download = 'LabTrace-Andrew-' + today + '.md'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
const pname = ref(''),
  description = ref(''),
  participants = ref<number[]>([])
function newProject() {
  pname.value = description.value = ''
  participants.value = []
  show('新建项目')
}
function create() {
  if (!pname.value.trim()) return
  db.value.projects.push({
    name: pname.value.trim(),
    people: [0, ...participants.value],
    description: description.value,
  })
  toProject(db.value.projects.length - 1)
}
const calendarDate = ref('')
function openDate(s: string) {
  calendarDate.value = s
  show('当日记录')
}
function editReadme() {
  readme.value = db.value.readme
  show('编辑 README')
}
function saveReadme() {
  db.value.readme = readme.value
  close()
}
</script>
<template>
  <div class="app" :class="{ dark, menu, journal, weeklyIssue: weeklyIssue || page === '教师工作台' }">
    <div class="shade" @click="menu = false" />
    <aside>
      <button class="logo" @click="go('工作台')">
        <svg width="33" height="35" viewBox="0 0 34 36" fill="none" aria-hidden="true">
          <path d="M2 24L17 16L32 24L17 33Z" fill="var(--heat-2)" />
          <path d="M2 17L17 9L32 17L17 26Z" fill="var(--heat-3)" />
          <path d="M2 10L17 2L32 10L17 19Z" fill="var(--brand)" /></svg
        >LabTrace
      </button>
      <div class="navscroll">
        <nav v-for="[label, items] in navigation" :key="label">
          <h4>{{ label }}</h4>
          <button
            v-for="[name, Icon] in items"
            :key="name"
            :class="{ active: page === name }"
            @click="go(name)"
          >
            <component :is="Icon" />{{ name }}
          </button>
        </nav>
        <nav>
          <h4>
            我的项目 <button title="新建项目" @click="newProject"><Plus :size="16" /></button>
          </h4>
          <button
            v-for="(p, i) in db.projects"
            :key="i"
            :class="{ active: project === i }"
            @click="toProject(i)"
          >
            <i :style="{ background: color(i) }" /><span class="cut">{{ p.name }}</span>
          </button>
        </nav>
      </div>
      <nav>
        <button @click="go('教师工作台')" :class="{ active: page === '教师工作台' }">
          <GraduationCap />教师工作台
        </button>
        <button @click="go('实验室管理')" :class="{ active: page === '实验室管理' }">
          <ShieldCheck />实验室管理</button
        ><button @click="show('个人设置')"><Settings2 />个人设置</button>
      </nav>
      <button class="account" @click="profile(0)">
        <Avatar :id="0" /><span class="fill"><strong>Andrew</strong><small>硕士研究生</small></span
        ><ChevronsUpDown :size="16" />
      </button>
    </aside>
    <main>
      <header>
        <button class="bare" title="切换侧栏" @click="menu = !menu"><PanelLeft /></button
        ><b class="divider" />
        <span class="crumb">{{
          project >= 0 ? '项目空间' : desk || lab.some((x) => x[0] === page) ? '实验室' : '个人空间'
        }}</span
        ><ChevronRight class="crumb" :size="15" /><span class="cut">{{ title }}</span>
        <div class="spacer" />
        <small v-if="desk" class="role-demo"
          ><span>{{ page === '教师工作台' ? '教师' : '管理员' }}视角 · </span>本地演示</small
        >
        <button v-else class="search" @click="search">
          <Search :size="16" /><span>搜索记录</span><kbd>⌘ K</kbd>
        </button>
        <button class="bare" title="切换主题" @click="dark = !dark">
          <Sun v-if="dark" /><Moon v-else />
        </button>
        <b class="divider" /><button title="个人主页" @click="profile(0)"><Avatar :id="0" /></button>
      </header>
      <div v-if="warning" class="warn">{{ warning }}</div>
      <div class="wrap">
        <Journal
          v-if="issue"
          v-model="date"
          :weekly="weeklyIssue"
          :today="today"
          :entries="own"
          :projects="db.projects"
          :week-rows="weekRows"
          :range="range"
          :published="history.some((r) => r.monday === start(date))"
          @edit="edit($event)"
          @write="edit(undefined, date)"
          @project="toProject"
          @page="go"
          @create="newProject"
          @review="review"
        />
        <template v-else-if="home">
          <section class="hero">
            <Landscape />
            <div class="greeting">
              <h1>{{ greeting }}，Andrew</h1>
              <div class="flex">
                <CalendarDays :size="16" />{{ today.slice(0, 4) }}年{{ dateLabel(today) }}
                <span>·</span> 第 {{ weekNo(today) }} 周
              </div>
            </div>
            <button class="primary write" @click="edit(undefined, today)"><Plus />写记录</button>
          </section>
        </template>
        <Admin v-else-if="page === '实验室管理'" v-model="db.admin" />
        <Teacher
          v-else-if="page === '教师工作台'"
          :db="db"
          :today="today"
          @admin="go('实验室管理')"
          @notify="notify"
        />
        <div v-else class="between pagetitle">
          <h1 v-if="journal">
            <span>{{ page.slice(0, 2) }}</span
            >{{ page.slice(2) }}
          </h1>
          <h1 v-else>{{ project >= 0 ? '项目空间' : title }}</h1>
          <button v-if="page === '项目空间' && project < 0" class="primary" @click="newProject">
            <FolderPlus />新建项目
          </button>
          <button
            v-else-if="page === '我的记录' || (project >= 0 && viewer === 'self')"
            class="primary"
            @click="edit(undefined, project >= 0 ? today : date)"
          >
            <Plus />写记录
          </button>
          <button
            v-if="page === '成长档案' && !member && viewer === 'self'"
            class="outline"
            title="包括私密记录，请妥善保管"
            @click="download"
          >
            <Download />导出记录
          </button>
        </div>
        <div v-if="!desk" :class="{ dashboard: home }">
          <div class="stack">
            <section
              class="card"
              v-if="(home && !journal) || page === '我的记录' || page === '我的周报'"
            >
              <div class="between weektitle" v-if="!weeklyIssue">
                <h2>
                  <CalendarRange class="brand" />{{
                    page === '我的周报'
                      ? '第 ' + weekNo(date) + ' 周'
                      : start(date) === start(today)
                        ? '本周记录'
                        : '第 ' + weekNo(date) + ' 周记录'
                  }}
                </h2>
                <div class="flex switch">
                  <button title="上一周" @click="date = add(date, -7)"><ChevronLeft /></button>{{ range
                  }}<button title="下一周" @click="date = add(date, 7)"><ChevronRight /></button
                  ><button class="tiny" @click="date = today">今天</button>
                </div>
              </div>
              <div class="between toolbar" v-if="!home && !weeklyIssue">
                <div v-if="page === '我的记录'" class="tabs">
                  <button
                    v-for="t in ['日视图', '周视图']"
                    :class="{ picked: tab === t }"
                    @click="tab = t"
                  >
                    {{ t }}
                  </button>
                </div>
                <small v-else
                  >{{ date.slice(0, 4) }} · {{ shared.length }} 条可分享，{{
                    weekRows.length - shared.length
                  }}
                  条仅自己</small
                >
                <button
                  v-if="page === '我的周报'"
                  class="primary"
                  :disabled="!shared.length"
                  @click="review"
                >
                  <Eye />发布预览
                </button>
                <input
                  v-else
                  class="date"
                  aria-label="选择日期"
                  type="date"
                  :value="date"
                  @change="date = ($event.target as HTMLInputElement).value || date"
                />
              </div>
              <div class="week" v-if="home || (page === '我的记录' && tab === '日视图')">
                <button
                  v-for="(d, i) in dates"
                  :key="d"
                  :class="{ current: d === date, today: d === today }"
                  :aria-pressed="d === date"
                  @click="date = d"
                >
                  <span>周{{ days[i] }}</span
                  ><b>{{ Number(d.slice(-2)) }}</b
                  ><i :class="{ marked: dayRows(d).length }" />
                </button>
              </div>
              <div v-for="d in tab === '周视图' || page === '我的周报' ? dates : [date]" :key="d">
                <div class="between daylabel">
                  <h3>
                    {{ d === today ? '今日记录' : dateLabel(d) }}<em>{{ dayRows(d).length }}</em>
                  </h3>
                  <button v-if="home" class="link" @click="toDay(date)">查看全部 <ChevronRight /></button
                  ><button v-else class="link" @click="edit(undefined, d)"><Plus />添加记录</button>
                </div>
                <EntryRow
                  v-for="e in dayRows(d)"
                  :key="e.id"
                  :entry="e"
                  :projects="db.projects"
                  @click="edit(e)"
                />
                <button
                  class="empty"
                  v-if="!dayRows(d).length && tab === '日视图' && page !== '我的周报'"
                  @click="edit(undefined, d)"
                >
                  <Plus />为这一天写下第一条记录
                </button>
              </div>
              <div class="weekly" v-if="page === '我的周报'">
                <h3>本周总结</h3>
                <textarea
                  v-model="db.summaries[start(date)]"
                  aria-label="本周总结"
                  rows="3"
                  placeholder="回顾这周的进展和问题（Markdown）"
                />
                <h3>下周计划</h3>
                <textarea
                  v-model="db.plans[start(date)]"
                  aria-label="下周计划"
                  rows="3"
                  placeholder="接下来想解决什么？"
                />
                <small>这两段会随周报发给所有能阅读该周报的人。仅自己可见的内容请写在私密记录中。</small>
                <button class="outline" v-if="shared.length" @click="review"><Eye />预览并发布</button>
                <small v-else>请先添加一条导师或实验室可见的记录。</small>
              </div>
              <button v-if="page !== '我的周报'" class="report-link" @click="go('我的周报')">
                <FileText />{{
                  history.some((r) => r.monday === start(date))
                    ? '周报已发布 · 查看详情'
                    : '整理本周周报'
                }}<ArrowRight />
              </button>
            </section>
            <section v-if="page === '我的周报'" class="card">
              <h2>已发布周报</h2>
              <details v-for="r in history" :key="r.monday">
                <summary>
                  {{ r.monday }} 至 {{ add(r.monday, 6) }}　·　第 {{ weekNo(r.monday) }} 周
                  <span v-if="feedbackFor(db, r).length" class="brand">　·　已批阅</span>
                </summary>
                <div
                  v-for="revision in db.reports
                    .filter((v) => v.author === 0 && v.monday === r.monday)
                    .reverse()"
                  :key="revision.published"
                >
                  <div
                    class="teacher-note"
                    v-for="feedback in feedbackFor(db, revision)"
                    :key="feedback.teacher"
                  >
                    <strong>{{ people[feedback.teacher][0] }} · 导师反馈</strong>
                    <small
                      >{{ revision.published === r.published ? '当前发布版' : '历史发布版' }} ·
                      {{ new Date(revision.published).toLocaleString('zh-CN') }}　·　仅师生可见</small
                    >
                    <p>{{ feedback.text || '老师已批阅。' }}</p>
                  </div>
                </div>
                <div
                  v-if="r.summary || r.plan"
                  class="prose"
                  v-html="md.render([r.summary, r.plan].join('\n\n'))"
                />
                <EntryRow
                  v-for="e in r.entries"
                  :key="e.id"
                  :projects="db.projects"
                  :entry="e"
                  @click="edit(e, e.day, true)"
                />
              </details>
            </section>
            <section v-if="home || page === '周报广场'" class="card">
              <div class="between">
                <h2><Activity class="brand" />{{ home ? '实验室动态' : '已发布的公开记录' }}</h2>
                <button class="link" v-if="home" @click="go('周报广场')">
                  查看全部 <ChevronRight />
                </button>
              </div>
              <button
                v-for="r in feed.slice(0, home ? 4 : undefined)"
                :key="r.entries[0].id"
                class="row event"
                @click="readReport(r.entries[0].id)"
              >
                <template v-for="e in r.entries.slice(0, 1)">
                  <Avatar :id="e.author" /><span class="fill"
                    ><strong
                      >{{ people[e.author][0] }}
                      <span>{{ e.star ? '标记了里程碑' : '发布了周报' }}</span> <b>·</b>
                      {{ db.projects[e.projects[0]]?.name || '个人记录' }}</strong
                    ><small>{{ e.title }}</small></span
                  >
                  <small>{{
                    home
                      ? iso(new Date(r.published)).slice(5).replace('-', ' 月 ') + ' 日'
                      : '第 ' + weekNo(e.day) + ' 周'
                  }}</small></template
                >
              </button>
            </section>
            <ProjectTimeline
              v-if="project >= 0"
              :key="project"
              v-model="viewer"
              :id="project"
              :projects="db.projects"
              :entries="all"
              @read="edit($event)"
              @back="go('项目空间')"
            />
            <section class="card" v-if="page === '实验室成员'">
              <button class="row" v-for="(p, i) in people" @click="profile(i)">
                <Avatar :id="i" /><span class="fill"
                  ><strong>{{ p[0] }}</strong
                  ><small>{{ roleInfo(i) }}</small></span
                ><ChevronRight />
              </button>
            </section>
            <template v-if="page === '成长档案'">
              <section class="card">
                <div class="between wrapline">
                  <div class="flex">
                    <Avatar :id="member" />
                    <div>
                      <h2>{{ people[member][0] }}</h2>
                      <small>{{ roleInfo(member) }}</small>
                    </div>
                  </div>
                  <div v-if="!member" class="tabs">
                    <button
                      v-for="(v, k) in views"
                      :class="{ picked: viewer === k }"
                      @click="viewer = k"
                    >
                      {{ v }}
                    </button>
                  </div>
                </div>
                <div v-if="!member" class="readme">
                  <div class="between">
                    <small>README.md</small
                    ><button class="link" v-if="viewer === 'self'" @click="editReadme">
                      <PenLine />编辑
                    </button>
                  </div>
                  <div class="prose" v-html="md.render(db.readme)" />
                </div>
                <div v-if="!member && (db.mode !== '隐藏' || viewer === 'self')" class="archcal">
                  <div class="between">
                    <h3>记录日历</h3>
                    <button class="link" v-if="viewer === 'self'" @click="show('个人设置')">
                      <Settings2 />{{ db.mode }}
                    </button>
                  </div>
                  <Calendar
                    :mode="db.mode === '隐藏' ? '单色' : db.mode"
                    :rows="archive"
                    :today="today"
                    @pick="(s) => (viewer === 'self' ? toDay(s) : openDate(s))"
                  />
                </div>
              </section>
              <section class="card">
                <div class="between">
                  <h2>成长时间线</h2>
                  <button
                    class="outline"
                    :class="{ brand: milestones }"
                    @click="milestones = !milestones"
                  >
                    <Star />{{ milestones ? '显示全部' : '只看里程碑' }}
                  </button>
                </div>
                <EntryRow
                  v-for="e in archive.filter((e) => !milestones || e.star)"
                  :key="e.id"
                  :entry="e"
                  :projects="db.projects"
                  long
                  @click="edit(e)"
                />
                <div class="empty" v-if="!archive.some((e) => !milestones || e.star)">暂无可见记录</div>
              </section>
            </template>
          </div>
          <div class="stack">
            <section v-if="(home && !journal) || (page === '项目空间' && project < 0)" class="card">
              <div class="between">
                <h2><FolderKanban class="brand" />我的项目</h2>
                <button v-if="home" class="link" @click="go('项目空间')">
                  全部项目 <ChevronRight />
                </button>
              </div>
              <button
                v-for="(p, i) in db.projects.slice(0, home ? 3 : undefined)"
                :key="i"
                class="row project"
                @click="toProject(i)"
              >
                <span class="tile" :style="{ '--accent': color(i) }"><component :is="icon(i)" /></span>
                <span class="fill"
                  ><strong>{{ p.name }}</strong
                  ><span class="avatars"
                    ><Avatar v-for="n in p.people.slice(0, 4)" :key="n" :id="n" /><small
                      >{{ p.people.length }} 人</small
                    ></span
                  ></span
                >
                <ChevronRight />
              </button>
              <button v-if="home" class="newproject" @click="newProject"><Plus />新建项目</button>
            </section>
            <section v-if="home" class="card calcard">
              <div class="between">
                <h2><CalendarDays class="brand" />记录日历</h2>
                <button class="bare" title="日历设置" @click="show('个人设置')">
                  <SlidersHorizontal :size="16" />
                </button>
              </div>
              <Calendar
                :mode="db.mode === '隐藏' ? '单色' : db.mode"
                :rows="own"
                :today="today"
                @pick="toDay"
              />
              <div class="between">
                <small>{{ db.mode === '隐藏' ? '仅本人可见' : '近 18 周' }}</small
                ><button class="link" @click="profile(0)">成长档案 <ArrowUpRight /></button>
              </div>
            </section>
          </div>
        </div>
        <footer>LabTrace　·　本地原型，数据仅保存在当前浏览器</footer>
      </div>
    </main>
    <dialog ref="dialog" @cancel="close" @click.self="close" aria-labelledby="caption">
      <div class="sheet">
        <div class="between">
          <h2 id="caption">{{ modal }}</h2>
          <button class="bare" aria-label="关闭" @click="close"><X /></button>
        </div>
        <template v-if="modal === '个人设置'">
          <h3>记录日历</h3>
          <div class="tabs">
            <button v-for="m in modes" :class="{ picked: db.mode === m }" @click="db.mode = m">
              {{ m }}
            </button>
          </div>
          <p>
            {{
              db.mode === '隐藏'
                ? '仅自己能看见单色日历，其他人看不到日历。'
                : db.mode === '单色'
                  ? '所有写过记录的日子使用同一种颜色。'
                  : '根据每天的记录条数显示不同深浅。'
            }}
            访客日历只统计他们有权阅读的记录。
          </p>
          <h3>外观</h3>
          <div class="tabs">
            <button :class="{ picked: journal }" :aria-pressed="journal" @click="journal = true">
              期刊版
            </button>
            <button :class="{ picked: !journal }" :aria-pressed="!journal" @click="journal = false">
              经典版
            </button>
          </div>
          <button class="outline" @click="dark = !dark">{{ dark ? '切换到浅色' : '切换到深色' }}</button>
          <p>LabTrace 本地设计原型。数据保存在这个浏览器中，请勿录入真实科研机密。</p>
          <details>
            <summary>Source Serif 4 · 字体许可</summary>
            <pre style="white-space: pre-wrap">{{ fontLicense }}</pre>
          </details>
        </template>
        <template v-else-if="modal === '编辑 README'">
          <textarea v-model="readme" rows="10" aria-label="个人介绍" />
          <button class="primary" @click="saveReadme">保存 README</button>
        </template>
        <template v-else-if="modal === '搜索' || modal === '当日记录'">
          <input
            v-if="modal === '搜索'"
            autofocus
            type="search"
            v-model="query"
            placeholder="搜索标题、正文、项目、标签或姓名"
          />
          <div v-else>{{ calendarDate }}</div>
          <EntryRow
            v-for="e in modal === '搜索' ? results : archive.filter((e) => e.day === calendarDate)"
            :key="e.id"
            :entry="e"
            :projects="db.projects"
            long
            @click="edit(e, e.day, modal === '当日记录')"
          />
          <small v-if="modal === '搜索' ? !results.length : !archive.some((e) => e.day === calendarDate)"
            >没有匹配的记录</small
          >
        </template>
        <form v-else-if="modal === '新建项目'" @submit.prevent="create">
          <label>项目名称<input autofocus required maxlength="40" v-model="pname" /></label>
          <label>研究方向或目标<textarea rows="3" v-model="description" /></label>
          <h3>项目成员</h3>
          <div class="flex wrapline">
            <span>Andrew（本人）</span
            ><label v-for="(p, i) in people.slice(1)" class="flex"
              ><input type="checkbox" v-model="participants" :value="i + 1" />{{ p[0] }}</label
            >
          </div>
          <small>项目关联不会自动公开成员的记录。</small>
          <button class="primary" :disabled="!pname.trim()">创建项目</button>
        </form>
        <template v-else-if="modal === '实验室周报' && report">
          <h3>{{ people[report.author][0] }} · 第 {{ weekNo(report.monday) }} 周</h3>
          <div v-for="e in report.entries" class="readme">
            <small>{{ e.day }}</small>
            <h3>{{ e.title }}</h3>
            <div class="prose" v-html="md.render(e.body)" />
          </div>
          <div class="prose" v-if="report.summary">
            <h3>本周总结</h3>
            <div v-html="md.render(report.summary)" />
          </div>
          <div class="prose" v-if="report.plan">
            <h3>下周计划</h3>
            <div v-html="md.render(report.plan)" />
          </div>
        </template>
        <template v-else-if="modal === '发布预览'">
          <div class="tabs">
            <button
              v-for="v in ['lab', 'mentor'] as const"
              :class="{ picked: preview === v }"
              @click="preview = v"
            >
              {{ views[v] }}视角
            </button>
          </div>
          <small
            >{{ range }}　该视角可见
            {{ reportRows.length }} 条，私密记录不会发布。确认后将同时更新两个视角。</small
          >
          <div v-for="e in reportRows" class="readme">
            <small>{{ e.day }} · {{ access[e.access] }}</small>
            <h3>{{ e.title }}</h3>
            <div class="prose" v-html="md.render(e.body)" />
          </div>
          <template v-if="reportRows.length">
            <div class="prose" v-if="db.summaries[start(date)]">
              <h3>本周总结</h3>
              <div v-html="md.render(db.summaries[start(date)])" />
            </div>
            <div class="prose" v-if="db.plans[start(date)]">
              <h3>下周计划</h3>
              <div v-html="md.render(db.plans[start(date)])" />
            </div>
          </template>
          <small v-if="!reportRows.length">此读者看不到本周内容。</small>
          <small v-if="db.admin.mentors[0] < 0">当前未分配导师，仅导师可见的记录不会分发。</small>
          <button class="primary" @click="publish"><Send />确认发布周报</button>
        </template>
        <form v-else-if="editing && modal" @submit.prevent="!readOnly && save()">
          <template v-if="!readOnly">
            <div class="between buffer">
              <small>{{
                pending[draftKey] ? '本地草稿 · 重新打开可继续编辑' : '修改会暂存在本机'
              }}</small
              ><button type="button" class="link" :disabled="!pending[draftKey]" @click="discard">
                丢弃草稿
              </button>
            </div>
            <input
              v-model="editing.title"
              class="editTitle"
              autofocus
              placeholder="记录标题"
              required
              maxlength="100"
            />
            <div class="flex wrapline">
              <input type="date" class="date" v-model="editing.day" required aria-label="记录日期" />
              <select v-model="editing.access" aria-label="发布后可见范围">
                <option v-for="(a, k) in access" :value="k">{{ a }}</option>
              </select>
              <button
                type="button"
                class="outline"
                :class="{ gold: editing.star }"
                @click="editing.star = !editing.star"
                :aria-pressed="editing.star"
              >
                <Star />里程碑
              </button>
            </div>
            <div class="between">
              <small>Markdown</small
              ><button class="link" type="button" @click="rendered = !rendered">
                {{ rendered ? '继续编辑' : '预览' }}
              </button>
            </div>
          </template>
          <template v-else
            ><small
              >{{ people[editing.author][0] }} · {{ editing.day }} · {{ access[editing.access] }}</small
            >
            <h2>{{ editing.title }}</h2></template
          >
          <textarea
            v-if="!rendered"
            v-model="editing.body"
            required
            rows="8"
            placeholder="今天有什么进展或新的想法？"
          />
          <div v-else class="prose" v-html="md.render(editing.body)" />
          <template v-if="!readOnly">
            <small>关联项目（可多选）</small>
            <div class="flex wrapline">
              <label
                v-for="(p, i) in db.projects"
                class="option"
                :class="{ picked: editing.projects.includes(i) }"
              >
                <input type="checkbox" v-model="editing.projects" :value="i" />{{ p.name }}</label
              >
            </div>
            <input v-model="textTags" placeholder="标签，用空格分隔" />
            <small
              >保存后仅本人看到改动，主动发布周报后才会分享。收窄可见范围会立即隐藏旧版中对应的内容。</small
            >
            <button class="primary" :disabled="!editing.title.trim() || !editing.body.trim()">
              <Check />保存记录
            </button>
          </template>
        </form>
      </div>
    </dialog>
    <div class="toast" role="status" v-if="notice">{{ notice }}</div>
  </div>
</template>
