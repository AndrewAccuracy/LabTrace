/** 离线摘录。只排列材料中的原句和关键词；无需模型，输出与正式推理明确区分。 */
import type { RequestData } from './catalog.ts'
export function excerpts({ task, documents }: RequestData) {
  const first = documents[0]
  const plain = (s: string) =>
    s
      .replace(/[#*_\x60]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
  if (task === 'tags') {
    const words = plain(first.title + ' ' + first.body).match(/[A-Za-z][A-Za-z0-9+-]*/g) ?? []
    const cn = Array.from(new Intl.Segmenter('zh', { granularity: 'word' }).segment(first.title))
      .filter((s) => s.isWordLike && s.segment.length >= 2)
      .map((s) => s.segment)
    return (
      [...new Set([...words, ...cn, first.project].filter(Boolean))].slice(0, 6).join('，') ||
      first.title
    )
  }
  if (task === 'polish')
    return first.body
      .trim()
      .replace(/[ \t]+/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
  const items = documents.map((d, i) => {
    const link = ' [' + (i + 1) + ']'
    const name = d.author + ' · ' + (d.project || '个人手记')
    const text = plain(d.body)
    const line = d.title + '　' + text
    switch (task) {
      case 'help':
        return /[?？]|困难|问题|卡在|请教|求助|待解决/.test(text) ? name + '　' + text + link : ''
      case 'meeting':
        return name + '　讨论「' + d.title + '」的进展与下一步' + link
      case 'overview':
        return name + '　' + line + link
      case 'library':
      case 'ask':
        return d.date + '　' + name + '\n' + line + link
      case 'week':
        return '- ' + line
      default:
        return d.date + '　' + name + '\n' + line + link
    }
  })
  if (task === 'library' || task === 'ask')
    return '以下为相关原文，需核对是否回答了问题。\n\n' + items.join('\n\n')
  if (task === 'meeting') return items.map((v, i) => i + 1 + '. ' + v).join('\n')
  return items.filter(Boolean).reverse().join('\n\n') || '没有找到明确的求助或问题。'
}
