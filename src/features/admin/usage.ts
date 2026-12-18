/* useMeter 按成员合计当月用量。仅离线时使用示例和每百万 Token 试算价格。 */
import { computed, type Ref } from 'vue'
import { useAI } from '../../stores/ai'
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
// 本机模式下只读网关返回的当月计量。费用按调用时单价累加，修改单价不影响过去的用量。
export function useMeter(settings: Ref<State['admin']>) {
  const ai = useAI()
  const meter = computed(() => {
    const config = ai.config
    if (!config)
      return {
        rows: usage,
        total,
        limits: settings.value.ai,
        price: (i?: number) => {
          const [input, output] = i === undefined ? total : usage[i]
          return cost(input, output, settings.value.ai)
        },
      }
    const rows = settings.value.roles.map(() => [0, 0, 0])
    const sum = [0, 0, 0]
    for (const u of ai.usage) {
      for (const group of [sum, rows[u.actor]]) {
        group[0] += u.input
        group[1] += u.output
        group[2]++
      }
    }
    return {
      rows,
      total: sum,
      limits: config,
      price: (i?: number) =>
        ai.usage.reduce((n, u) => (i === undefined || u.actor === i ? n + u.cost : n), 0).toFixed(4),
    }
  })
  const used = computed(() => meter.value.total[0] + meter.value.total[1])
  return { meter, used, ai }
}
