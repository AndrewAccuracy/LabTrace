export type Access = 'private' | 'lab' | 'mentor'
export type Viewer = 'self' | 'mentor' | 'lab'
export type Mode = '单色' | '活跃度' | '隐藏'
export type Entry = {
  id: string
  author: number
  day: string
  time: string
  title: string
  body: string
  projects: number[]
  tags: string[]
  access: Access
  star: boolean
}
export type Report = {
  author: number
  monday: string
  entries: Entry[]
  published: string
  recipient?: number
  summary?: string
  plan?: string
  limits?: Record<string, Access>
}
export type Project = { name: string; people: number[]; description: string }
export type Review = { teacher: number; text: string; at: string }
export const adminDefaults = () => ({
  mentors: [3, 3, 3, -1, 3, -1],
  roles: ['学生', '学生', '学生', '老师', '学生', '已毕业'],
  invites: [] as { code: string; role: string; expires: string; disabled: boolean }[],
  ai: { enabled: false, model: 'lab-demo', lab: 1000000, individual: 200000, priceIn: 8, priceOut: 24 },
})
export type State = {
  admin: ReturnType<typeof adminDefaults>
  reviews: Record<string, Review>
  reviewDrafts: Record<string, string>
  entries: Entry[]
  reports: Report[]
  projects: Project[]
  mode: Mode
  readme: string
  summaries: Record<string, string>
  plans: Record<string, string>
}
export const pad = (n: number) => String(n).padStart(2, '0')
export const iso = (d: Date) => [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join('-')
export const localDate = (s: string) => new Date(s + 'T12:00:00')
export const add = (s: string, n: number) => {
  const d = localDate(s)
  d.setDate(d.getDate() + n)
  return iso(d)
}
export const weekday = (s: string) => (localDate(s).getDay() + 6) % 7
export const start = (s: string) => add(s, -weekday(s))
export const week = (s: string) => Array.from({ length: 7 }, (_, i) => add(start(s), i))
export const weekNo = (s: string) => {
  const thursday = add(start(s), 3)
  return (
    1 +
    Math.round((+localDate(start(s)) - +localDate(start(thursday.slice(0, 4) + '-01-04'))) / 604800000)
  )
}
export function visible(entries: Entry[], v: Viewer) {
  return entries.filter(
    (e) => v === 'self' || e.access === 'lab' || (v === 'mentor' && e.access === 'mentor'),
  )
}
export function draft(entries: Entry[], s: string) {
  return entries.filter((e) => e.author === 0 && start(e.day) === start(s))
}
export function snapshot(entries: Entry[], s: string): Report {
  const shareable = visible(draft(entries, s), 'mentor')
  if (!shareable.length) throw Error('没有可发布的内容')
  return {
    author: 0,
    monday: start(s),
    published: new Date().toISOString(),
    entries: JSON.parse(JSON.stringify(shareable)),
  }
}
export function latest(reports: Report[]) {
  const current = new Map<string, Report>()
  for (const report of reports) current.set(report.author + '@' + report.monday, report)
  return [...current.values()].reverse()
}
// Revocations apply even when a later draft broadens the audience again.
export function replaceEntry(db: State, next: Entry) {
  const i = db.entries.findIndex((e) => e.id === next.id)
  if (i < 0) {
    db.entries.push(next)
    return
  }
  const rank = { private: 0, mentor: 1, lab: 2 }
  for (const r of db.reports) {
    const old = r.entries.find((e) => e.id === next.id)
    if (!old) continue
    const limit = r.monday !== start(next.day) ? 'private' : next.access
    if (rank[limit] < rank[r.limits?.[next.id] ?? old.access]) {
      r.limits ??= {}
      r.limits[next.id] = limit
    }
  }
  db.entries[i] = next
}
// The project and archive previews use Andrew's current mentor. The teacher desk supplies its own reader.
export function publicReports(
  db: State,
  v: Exclude<Viewer, 'self'>,
  teacher = db.admin.mentors[0],
): Report[] {
  const students = v === 'mentor' ? supervised(db.admin, teacher) : []
  return latest(db.reports).flatMap((r) => {
    // Only pre-mentorship samples omit the recipient. They were shared with 周明远.
    const recipient = r.recipient ?? 3
    const canRead = students.includes(r.author) && recipient === teacher
    const entries = visible(
      r.entries.map((e) => ({ ...e, access: r.limits?.[e.id] ?? e.access })),
      canRead ? 'mentor' : 'lab',
    )
    const { author, monday, published, summary, plan } = r
    return entries.length ? [{ author, monday, published, summary, plan, entries }] : []
  })
}
export function migrateState(saved: Partial<State>): State {
  const admin = { ...adminDefaults(), ...saved.admin }
  admin.mentors = admin.roles.map((role, i) =>
    role === '学生' && admin.roles[admin.mentors[i]] === '老师' ? admin.mentors[i] : -1,
  )
  return { reviews: {}, reviewDrafts: {}, ...saved, admin } as State
}
export function changeRole(admin: State['admin'], i: number, role: string) {
  if (admin.roles[i] === role) return
  admin.roles[i] = role
  admin.mentors = admin.mentors.map((m, id) => (m === i || id === i ? -1 : m))
}
export function supervised(admin: State['admin'], teacher: number) {
  return admin.roles.flatMap((role, i) =>
    role === '学生' && admin.mentors[i] === teacher && admin.roles[teacher] === '老师' ? [i] : [],
  )
}
export function versionKey(r: Report) {
  return [r.author, r.monday, r.published].join('/')
}
export function reviewKey(teacher: number, r: Report) {
  return teacher + '/' + versionKey(r)
}
export function mentorReports(db: State, teacher: number) {
  const students = supervised(db.admin, teacher)
  return publicReports(db, 'mentor', teacher)
    .filter((r) => students.includes(r.author))
    .sort(
      (a, b) => b.monday.localeCompare(a.monday) || Date.parse(b.published) - Date.parse(a.published),
    )
}
export function feedbackFor(db: State, r: Report) {
  return Object.entries(db.reviews)
    .filter(([key, review]) => key === reviewKey(review.teacher, r))
    .map(([, review]) => review)
}
export function timeline(db: State, v: Viewer) {
  const rows = publicReports(db, v === 'self' ? 'lab' : v).flatMap((r) => r.entries)
  return v === 'self' ? [...db.entries, ...rows.filter((e) => e.author !== 0)] : rows
}
export const people = [
  ['Andrew', '多模态学习 · 2026 级硕士生'],
  ['林知夏', '视觉语言模型 · 2025 级硕士生'],
  ['陈屿', '自然语言处理 · 2024 级博士生'],
  ['周明远', '机器学习 · 指导老师'],
  ['苏禾', '人机交互 · 2026 级硕士生'],
  ['许言', '计算机视觉 · 已毕业'],
]
export function seed(today: string): State {
  const projects: Project[] = [
    {
      name: '多模态大模型研究',
      people: [0, 1, 3, 5],
      description: '研究图像与文本的对齐方法，追踪复现实验和模型评估。',
    },
    {
      name: 'LabTrace 平台开发',
      people: [0, 4, 2],
      description: '为实验室搭建科研记录、周报与个人成长档案。',
    },
    {
      name: '知识图谱构建',
      people: [0, 2, 3],
      description: '从论文中抽取实体与关系，构建可检索的知识图谱。',
    },
  ]
  const entries: Entry[] = [],
    reports: Report[] = []
  function make(
    author: number,
    day: string,
    time: string,
    title: string,
    body: string,
    p: number,
    tags: string[],
    access: Access = 'lab',
    star = false,
  ): Entry {
    return {
      id: [author, day, time].join('/'),
      author,
      day,
      time,
      title,
      body,
      projects: [p],
      tags,
      access,
      star,
    }
  }
  entries.push(
    make(
      0,
      today,
      '15:42',
      'CLIP 模型对比实验与结果分析',
      '## 实验进展\n固定训练集和随机种子，比较两种图像预处理方式。\n\n- 完成基线评估\n- 整理难例，检查文本与图像是否匹配\n\n**下一步** 复核长文本样本。',
      0,
      ['对比实验', 'CLIP'],
    ),
    make(
      0,
      today,
      '10:26',
      '周报编辑器交互设计',
      '尝试把日视图和周视图关联到同一条记录。\n\n需要验证修改后的内容如何影响已经发布的周报。',
      1,
      ['产品设计'],
      'private',
    ),
  )
  const topics = [
    ['消融实验方案梳理', '分组控制视觉编码器、投影层和训练步数。'],
    ['完成个人主页原型', '把个人介绍和成长时间线放在一起，邀请组员试用。'],
    ['文献实体抽取与去重', '核对论文标题和 DOI，整理无法自动合并的条目。'],
    ['精读对比学习论文', '梳理损失函数与负样本采样之间的关系。'],
    ['记录日历的隐私设计', '只统计当前读者可见的记录，避免从色块推断私人活动。'],
    ['图数据库查询实验', '按年份和研究方向检索论文，分析返回的路径。'],
  ]
  for (let i = 1; i < 128; i++) {
    if (i > 1 && ((i * 113) % 31 < 8 || weekday(add(today, -i)) === 6)) continue
    const j = (i * 7 + Math.floor(i / 7)) % topics.length
    entries.push(
      make(
        0,
        add(today, -i),
        '14:30',
        topics[j][0],
        topics[j][1],
        j % 3,
        ['研究笔记'],
        i % 5 === 0 ? 'mentor' : 'lab',
        i === 4 || i === 17 || i === 34,
      ),
    )
  }
  for (let i = 4; i > 0; i--) {
    const r = snapshot(entries, add(today, -7 * i))
    r.published = add(r.monday, 6) + 'T13:40:00'
    reports.push(r)
  }
  const samples = [
    make(
      3,
      add(start(today), -4),
      '11:40',
      '知识图谱中的关系标注规范',
      '已整理新一版标注规范，组会时一起复核分歧较大的样本。',
      2,
      ['组会'],
    ),
    make(
      4,
      add(start(today), -3),
      '14:10',
      '完成首轮交互原型测试',
      '邀请三名同学体验了周报预览，下一轮将重点验证手机端的填写体验。',
      1,
      ['产品设计'],
      'lab',
      true,
    ),
    make(
      2,
      add(start(today), -2),
      '13:40',
      '论文实体链接与消歧',
      '整理了同名实体的识别规则，补充了缩写的映射表。',
      2,
      ['实体链接'],
    ),
    make(
      1,
      add(start(today), -1),
      '16:20',
      '视觉语言模型的指令微调',
      '完成了多轮对话样本的清洗和格式转换，开始小规模训练。',
      0,
      ['微调'],
    ),
  ]
  for (const e of samples)
    reports.push({
      author: e.author,
      monday: start(e.day),
      entries: [e],
      published: e.day + 'T' + e.time + ':00',
    })
  const reviews: State['reviews'] = {}
  const examples = [
    {
      author: 1,
      project: 0,
      title: '图文检索中的长文本偏差',
      body: '把测试集按描述长度分成三组后，长文本组的召回率下降最明显。检查了 30 组失败样本，其中 18 组在分词时丢失了关键属性。',
      question: '想请教一下，下一轮应该优先做分段编码，还是先用更长的上下文重新训练？',
      plan: '固定视觉编码器，比较截断、分段平均和最大池化三种策略。',
    },
    {
      author: 2,
      project: 2,
      title: '补充论文实体的同名消歧规则',
      body: '比对了作者、单位与合作者三类字段。对姓名缩写完全一致的样本，加入合作者关系可以减少错误合并。',
      question: '',
      plan: '抽样复核跨校同名作者的匹配结果，整理标注分歧。',
    },
    {
      author: 4,
      project: 1,
      title: '完成移动端周报预览测试',
      body: '邀请四位同学分别用手机和电脑检查同一份周报。两位同学在预览时没有注意到导师与成员视角的区别。',
      question: '',
      plan: '调整预览标题和可见范围提示，再做一轮可用性测试。',
    },
  ]
  for (const item of examples) {
    const day = add(start(today), Math.min(Math.max(0, weekday(today) - 1), item.author === 1 ? 2 : 1))
    const time = item.author === 1 ? '15:40' : item.author === 2 ? '11:30' : '10:10'
    const record = make(item.author, day, time, item.title, item.body, item.project, ['研究进展'])
    const report: Report = {
      author: item.author,
      monday: start(today),
      published: day + 'T' + time + ':00',
      entries: [record],
      plan: item.plan,
      recipient: 3,
    }
    if (item.question)
      report.entries.push(
        make(item.author, day, '15:35', '想和老师讨论', item.question, item.project, [], 'mentor'),
      )
    reports.push(report)
    if (item.author === 4)
      reviews[reviewKey(3, report)] = {
        teacher: 3,
        text: '可以在下一轮测试中先让同学说出预期的读者，再核对预览结果。',
        at: day + 'T12:00:00',
      }
  }
  return {
    reviews,
    reviewDrafts: {},
    admin: adminDefaults(),
    projects,
    entries,
    reports,
    summaries: {},
    plans: {},
    mode: '单色',
    readme:
      '## 你好，我是 Andrew 👋\n研究图像与语言如何建立联系，也喜欢为实验室做一些好用的小工具。\n\n**研究方向**　多模态学习、计算机视觉',
  }
}
