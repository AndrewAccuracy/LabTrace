/** 文档导航回归。运行 npm test，检查各级 README 的本地链接、目录入口和页面锚点。 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { resolve, relative, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import MarkdownIt from 'markdown-it'

const root = fileURLToPath(new URL('../', import.meta.url))
const markdown = new MarkdownIt({ html: true })
const readmes = [
  'README.md',
  'server/README.md',
  'scripts/README.md',
  'tests/README.md',
  'src/README.md',
]
for (const item of readdirSync(resolve(root, 'src'), { recursive: true, withFileTypes: true })) {
  if (item.isDirectory()) readmes.push(relative(root, resolve(item.parentPath, item.name, 'README.md')))
}
test('从项目首页可以逐级进入模块说明，文档引用的源码与截图存在', () => {
  const visited = new Set<string>()
  function check(name: string) {
    if (visited.has(name)) return
    visited.add(name)
    const text = readFileSync(resolve(root, name), 'utf8')
    const html = markdown.render(text)
    for (const match of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
      const link = decodeURIComponent(match[1])
      if (/^[a-z]+:/i.test(link)) continue
      if (link.startsWith('#')) {
        assert.ok(
          text.split('\n').some((line) => line === '## ' + link.slice(1)),
          name + ' → ' + link,
        )
        continue
      }
      const path = resolve(root, dirname(name), link.split('#')[0])
      assert.ok(existsSync(path), name + ' → ' + link)
      if (path.endsWith('.md')) check(relative(root, path))
    }
  }
  check('README.md')
  for (const name of readmes) assert.ok(visited.has(name), '缺少 README 或没有导航链接 · ' + name)
})
