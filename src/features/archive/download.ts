/* 个人 Markdown 导出。只在本人档案调用 downloadArchive，文件包含私密记录。 */
import { self } from '../../stores/session'
import { people } from '../../domain'
import { access } from '../../shared/ui'
import { useWorkspace } from '../../stores/workspace'

export function downloadArchive() {
  const { today, db, own } = useWorkspace()
  const data = [
    '# ' + people[self][0] + ' · LabTrace',
    db.readme,
    ...own.map((e) =>
      [
        '## ' + e.day + ' ' + e.title,
        access[e.access] + ' · ' + e.projects.map((i) => db.projects[i].name).join('、'),
        e.tags.map((t) => '#' + t).join(' '),
        e.body,
      ].join('\n\n'),
    ),
  ]
  for (const monday of new Set([...Object.keys(db.summaries), ...Object.keys(db.plans)])) {
    data.push('## 周报 ' + monday, db.summaries[monday] || '', db.plans[monday] || '')
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([data.join('\n\n')], { type: 'text/markdown' }))
  a.download = 'LabTrace-' + people[self][0] + '-' + today + '.md'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
