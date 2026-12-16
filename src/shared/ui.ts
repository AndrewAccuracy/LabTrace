/* 显示层共用的中文标签、图标与日期格式。Markdown 一律通过 md 渲染，禁用原始 HTML 和图片。 */
import {
  AudioLines,
  Boxes,
  Network,
  Orbit,
  BookOpen,
  LockKeyhole,
  GraduationCap,
  UsersRound,
  Layers,
} from 'lucide-vue-next'
import MarkdownIt from 'markdown-it'
import { weekday } from '../domain'
export const md = new MarkdownIt({ html: false, breaks: true })
md.disable('image')
export const icons = [Orbit, Layers, Network, AudioLines, Boxes, BookOpen]
const projectColors = ['pine', 'clay', 'ochre', 'berry', 'olive', 'walnut']
export const color = (id: number) => `var(--project-${projectColors[id % projectColors.length]})`
export const icon = (id: number) => icons[id % icons.length]
export const access = { private: '仅自己', mentor: '本人和导师', lab: '实验室公开' }
export const locks = { private: LockKeyhole, mentor: GraduationCap, lab: UsersRound }
export const views = { self: '本人', mentor: '导师', lab: '实验室成员' } as const
export const modes = ['单色', '活跃度', '隐藏'] as const
export const days = '一二三四五六日'
export const dateLabel = (d: string) =>
  Number(d.slice(5, 7)) + '月' + Number(d.slice(8)) + '日  星期' + days[weekday(d)]
