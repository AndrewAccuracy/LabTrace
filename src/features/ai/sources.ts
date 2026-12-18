/** 先应用阅读规则，再筛选日期、关键词与勾选项。保留原始条目供引用，网络只接收投影后的字段。 */
import {
  start,
  add,
  mentorReports,
  publicReports,
  people,
  reviewKey,
  type Entry,
  type State,
} from '../../domain/index.ts'
import { sectionOf, needsQuestion, singleEntry, type DocumentInput, type Task } from './catalog.ts'

export type Selection = {
  task: Task
  date: string
  teacher: number
  student: number
  question: string
  privateNotes: boolean
}
export type Source = { id: string; entry: Entry; data: DocumentInput }
function source(db: State, entry: Entry, extra = ''): Source {
  return {
    id: entry.id,
    entry,
    data: {
      author: people[entry.author][0],
      date: entry.day,
      project: entry.projects
        .map((i) => db.projects[i]?.name)
        .filter(Boolean)
        .join('、'),
      title: entry.title,
      body: [extra, entry.body].filter(Boolean).join('\n'),
      access: entry.access,
    },
  }
}
export function candidates(db: State, options: Selection) {
  const { task, date, teacher, student, privateNotes } = options
  const area = sectionOf(task)
  let rows: Source[]
  if (area === 'personal') {
    rows = db.entries
      .filter(
        (e) =>
          e.author === (db.self ?? 0) &&
          (task === 'week' ? e.access === 'lab' : privateNotes || e.access !== 'private'),
      )
      .map((e) => source(db, e))
  } else {
    const reports = area === 'teacher' ? mentorReports(db, teacher) : publicReports(db, 'lab')
    rows = reports
      .filter((r) => area !== 'teacher' || student < 0 || r.author === student)
      .flatMap((r) => {
        const feedback = task === 'direction' ? db.reviews[reviewKey(teacher, r)]?.text : undefined
        const context = [
          r.summary && '周总结 · ' + r.summary,
          r.plan && '计划 · ' + r.plan,
          feedback && '导师反馈 · ' + feedback,
        ]
          .filter(Boolean)
          .join('\n')
        return r.entries.map((e, i) => source(db, e, i === 0 ? context : ''))
      })
  }
  const monday = start(date),
    sunday = add(monday, 6)
  return rows
    .filter(({ entry: e }) => {
      if (task === 'month') return e.day.startsWith(date.slice(0, 7))
      if (task === 'year') return e.day.startsWith(date.slice(0, 4))
      if (['week', 'overview', 'help', 'meeting'].includes(task))
        return e.day >= monday && e.day <= sunday
      return true
    })
    .sort((a, b) => (b.entry.day + b.entry.time).localeCompare(a.entry.day + a.entry.time))
}

// 英文术语完整匹配，中文用连续双字检索。问题含 CLIP 等专有名词时不靠“模型”等泛词召回。
function terms(text: string) {
  const words = text.toLowerCase().match(/[a-z][a-z0-9+_.-]*|[\u4e00-\u9fff]+/g) ?? []
  const anchors = words.filter((w) => /^[a-z]/.test(w)).map((w) => w.replace(/[.-]+$/, ''))
  const pairs = words
    .filter((w) => !/^[a-z]/.test(w))
    .flatMap((w) => Array.from({ length: w.length - 1 }, (_, i) => w.slice(i, i + 2)))
  return {
    anchors,
    pairs: [...new Set(pairs)].filter(
      (w) =>
        ![
          '我们',
          '之前',
          '遇到',
          '什么',
          '问题',
          '有人',
          '做过',
          '没有',
          '有没',
          '如何',
          '实验',
          '研究',
          '模型',
          '室之',
          '验室',
          '过什',
          '到过',
        ].includes(w),
    ),
  }
}
export function searchSources(rows: Source[], question: string) {
  const { anchors, pairs } = terms(question)
  return rows
    .map((row) => {
      const { data, entry } = row
      const title = [data.title, data.project, ...entry.tags].join(' ').toLowerCase()
      const body = [data.body, data.author].join(' ').toLowerCase()
      const matches = (t: string) => (title.includes(t) ? 3 : body.includes(t) ? 1 : 0)
      if (anchors.length && !anchors.some(matches)) return { row, score: 0 }
      const score =
        anchors.reduce((n, t) => n + matches(t) * 5, 0) + pairs.reduce((n, t) => n + matches(t), 0)
      return { row, score }
    })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((r) => r.row)
}
export function selectSources(rows: Source[], task: Task, question: string, entryId: string) {
  if (singleEntry(task)) return rows.filter((s) => s.id === entryId)
  if (needsQuestion(task)) return searchSources(rows, question).slice(0, 12)
  return rows
}

// 大量周报先确保每个学生的材料均能进入教师视图，再按时间补足剩余额度。
function sample(rows: Source[], task: Task, max: number) {
  if (rows.length <= max) return rows
  const authors = new Set<number>()
  const chosen = new Set<Source>()
  if (sectionOf(task) === 'teacher') {
    for (const row of rows) {
      if (!authors.has(row.entry.author)) chosen.add(row)
      authors.add(row.entry.author)
    }
  }
  const pool = rows.filter((r) => !chosen.has(r))
  const slots = max - chosen.size
  for (let i = 0; i < slots; i++)
    chosen.add(pool[Math.round((i * (pool.length - 1)) / Math.max(slots - 1, 1))])
  return rows.filter((row) => chosen.has(row))
}
// 长周期任务按时间均匀取样，避免只覆盖最近几周。界面会明确显示省略的数量和截取后的文字。
export function pack(rows: Source[], task: Task, question = '') {
  const sliced = sample(rows, task, 40)
  const { anchors, pairs } = terms(question)
  const perEntry = singleEntry(task) ? 6000 : Math.floor(5200 / Math.max(1, sliced.length))
  return sliced.map((row) => {
    const { body } = row.data
    if (body.length <= perEntry) return row
    // 长文命中位于末尾时，围绕关键词截取，避免把检索到的证据切掉。
    const lower = body.toLowerCase()
    const hit = [...anchors, ...pairs].map((w) => lower.indexOf(w)).find((i) => i >= 0) ?? 0
    const offset = Math.min(body.length - perEntry, Math.max(0, hit - Math.floor(perEntry / 3)))
    return {
      ...row,
      data: {
        ...row.data,
        body: (offset ? '…' : '') + body.slice(offset, offset + perEntry) + '…（节选）',
      },
    }
  })
}
