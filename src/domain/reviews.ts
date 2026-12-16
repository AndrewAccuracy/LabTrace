/* 批阅与反馈。按导师和具体发布版本生成 reviewKey，避免新版继承旧批阅状态。 */
import type { State, Report } from './models.ts'
import { supervised } from './members.ts'
import { publicReports } from './reports.ts'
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
