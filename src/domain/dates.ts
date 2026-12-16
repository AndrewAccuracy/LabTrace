/* 本地日历与 ISO 周序。传入 YYYY-MM-DD，用 start 取得周一，用 week 列出七天。 */
export const pad = (n: number) => String(n).padStart(2, '0')
export const iso = (d: Date) => [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join('-')
// 按本地中午构造日期，避免把 YYYY-MM-DD 当成 UTC 零点。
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
