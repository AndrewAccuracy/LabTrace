/* 浏览器存储适配层。工作区、未保存草稿、界面偏好分开读写，调用方负责显示失败提示。 */
import { adminDefaults, type State, type Entry } from '../domain/index.ts'
import { seed } from './seed.ts'
export function migrateState(saved: Partial<State>): State {
  const admin = { ...adminDefaults(), ...saved.admin }
  admin.mentors = admin.roles.map((role, i) =>
    role === '学生' && admin.roles[admin.mentors[i]] === '老师' ? admin.mentors[i] : -1,
  )
  return { reviews: {}, reviewDrafts: {}, ...saved, admin } as State
}

export type Drafts = Record<string, { row: Entry; tags: string }>
const key = 'labtrace.demo.2'
const bufferKey = key + '.draft'
const layoutKey = 'labtrace.layout'

// 测试可以传入内存存储。浏览器禁用存储时，访问 localStorage 自身也可能抛错。
type StoragePort = Pick<Storage, 'getItem' | 'setItem'>
export function localRepository(storage?: StoragePort) {
  const read = (name: string) => (storage ?? window.localStorage).getItem(name)
  const write = (name: string, value: string) => (storage ?? window.localStorage).setItem(name, value)
  return {
    load(today: string) {
      const raw = read(key)
      if (raw === null) return seed(today)
      const saved = JSON.parse(raw)
      if (
        !Array.isArray(saved?.entries) ||
        !Array.isArray(saved.reports) ||
        !Array.isArray(saved.projects)
      ) {
        throw new Error('无法识别存档格式')
      }
      return migrateState(saved)
    },
    save(db: State) {
      write(key, JSON.stringify(db))
    },
    loadDrafts(): Drafts {
      const drafts = JSON.parse(read(bufferKey) ?? '{}')
      if (!drafts || typeof drafts !== 'object' || Array.isArray(drafts))
        throw new Error('无法识别草稿格式')
      return drafts
    },
    saveDrafts(drafts: Drafts) {
      write(bufferKey, JSON.stringify(drafts))
    },
    loadLayout() {
      return read(layoutKey) !== 'classic'
    },
    saveLayout(journal: boolean) {
      write(layoutKey, journal ? 'journal' : 'classic')
    },
  }
}
export const repository = localRepository()
