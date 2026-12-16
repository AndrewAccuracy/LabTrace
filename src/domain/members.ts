/* 演示名册与指导关系。身份变更调用 changeRole，教师名单由 supervised 筛选。 */
import type { State } from './models.ts'
// 人员下标也是旧数据中的成员 ID，不能随意重排。
export const people = [
  ['Andrew', '多模态学习 · 2026 级硕士生'],
  ['林知夏', '视觉语言模型 · 2025 级硕士生'],
  ['陈屿', '自然语言处理 · 2024 级博士生'],
  ['周明远', '机器学习 · 指导老师'],
  ['苏禾', '人机交互 · 2026 级硕士生'],
  ['许言', '计算机视觉 · 已毕业'],
]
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
