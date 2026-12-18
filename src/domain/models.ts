/* 数据契约。新增字段时同步维护默认值、旧数据迁移和测试。 */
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
export type Project = {
  owner?: number
  pending?: number[]
  name: string
  people: number[]
  description: string
}
export type Review = { teacher: number; text: string; at: string }
export const adminDefaults = () => ({
  mentors: [3, 3, 3, -1, 3, -1],
  roles: ['学生', '学生', '学生', '老师', '学生', '已毕业'],
  invites: [] as { code: string; role: string; expires: string; disabled: boolean }[],
  ai: { enabled: false, model: 'lab-demo', lab: 1000000, individual: 200000, priceIn: 8, priceOut: 24 },
})
export type State = {
  self?: number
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
