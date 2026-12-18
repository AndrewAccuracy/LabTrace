/** 基于可见记录、项目、标签与双链构图。固定起点和迭代次数，搜索时不改变原有布局。 */
import type { Entry, Project } from '../../domain'
export type Point = {
  id: string
  title: string
  kind: '记录' | '标签' | '项目'
  entry?: Entry
  x: number
  y: number
  dx: number
  dy: number
}
export function network(entries: Entry[], projects: Project[]) {
  const nodes = new Map<string, Point>()
  const links: { a: Point; b: Point }[] = []
  const titles = new Map<string, Point[]>()
  function node(id: string, title: string, kind: Point['kind'], entry?: Entry) {
    if (!nodes.has(id)) {
      const n = nodes.size,
        t = n * 2.4,
        r = 12 + Math.sqrt(n) * 16
      nodes.set(id, {
        id,
        title,
        kind,
        entry,
        x: 380 + Math.cos(t) * r,
        y: 240 + Math.sin(t) * r,
        dx: 0,
        dy: 0,
      })
    }
    return nodes.get(id)!
  }
  for (const e of entries) {
    const p = node('e' + e.id, e.title, '记录', e)
    titles.set(e.title, [...(titles.get(e.title) || []), p])
  }
  for (const e of entries) {
    const a = nodes.get('e' + e.id)!
    const neighbors = new Set<Point>()
    for (const i of e.projects) neighbors.add(node('p' + i, projects[i].name, '项目'))
    for (const tag of e.tags.slice(0, 8)) neighbors.add(node('t' + tag, '#' + tag, '标签'))
    for (const match of e.body.matchAll(/\[\[([^\]\n]+)\]\]/g)) {
      for (const other of titles.get(match[1].trim()) || []) if (other !== a) neighbors.add(other)
    }
    for (const b of neighbors) links.push({ a, b })
  }
  const points = [...nodes.values()]
  for (let round = 0; round < 85; round++) {
    for (const a of points) {
      a.dx = (380 - a.x) * 0.045
      a.dy = (240 - a.y) * 0.06
      for (const b of points) {
        const x = a.x - b.x,
          y = a.y - b.y,
          k = 330 / (x * x + y * y + 8)
        a.dx += x * k
        a.dy += y * k
      }
    }
    for (const { a, b } of links) {
      const x = (a.x - b.x) * 0.14,
        y = (a.y - b.y) * 0.14
      a.dx -= x
      a.dy -= y
      b.dx += x
      b.dy += y
    }
    for (const n of points) {
      n.x = Math.min(695, Math.max(65, n.x + Math.tanh(n.dx / 12) * 10))
      n.y = Math.min(437, Math.max(24, n.y + Math.tanh(n.dy / 12) * 10))
    }
  }
  // 让小规模记录也能铺开，避免标签叠在画布中央。
  for (const key of ['x', 'y'] as const) {
    const coords = points.map((n) => n[key])
    const min = Math.min(...coords),
      max = Math.max(...coords)
    const center = key === 'x' ? 380 : 230,
      span = key === 'x' ? 510 : 310
    const ratio = Math.min(6, span / Math.max(1, max - min))
    for (const n of points) n[key] = center + (n[key] - (max + min) / 2) * ratio
  }
  return { points, links }
}
