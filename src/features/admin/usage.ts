/* AI 用量示例。按成员下标提供输入、输出和请求次数，cost 用每百万 Token 单价试算费用。 */
import type { State } from '../../domain'
export const usage = [
  [125420, 32102, 86],
  [98320, 21450, 62],
  [76231, 18210, 51],
  [25610, 3407, 14],
  [40023, 8007, 31],
  [0, 0, 0],
]
export const units = (n: number) => n.toLocaleString('zh-CN')
export const cost = (i: number, o: number, prices: State['admin']['ai']) =>
  ((prices.priceIn * i + prices.priceOut * o) / 1000000).toFixed(2)
export const total = usage.reduce((a, b) => a.map((v, i) => v + b[i]), [0, 0, 0])
export const used = total[0] + total[1]
