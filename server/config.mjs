/** 两个独立模型端点。仅服务器持有凭据；公开状态只返回模型、地址和是否配置。 */
import { randomUUID } from 'node:crypto'

export class Failure extends Error {
  constructor(message, status = 400) {
    super(message)
    this.status = status
  }
}
const parse = (s, max = 300) => {
  if (typeof s !== 'string' || s.length > max || /[\r\n]/.test(s))
    throw new Failure('模型配置格式不正确')
  return s.trim()
}
function endpoint(kind, raw) {
  const base = parse(raw.base).replace(/\/+$/, '')
  const model = parse(raw.model, 120)
  if (!base && !model && kind === 'cloud') return { base: '', model: '' }
  if (!base || !model) throw new Failure('请同时填写服务地址和模型名称')
  let url
  try {
    url = new URL(base)
  } catch {
    throw new Failure('请使用完整的接口根地址')
  }
  if (url.username || url.password || url.search || url.hash)
    throw new Failure('服务地址不能包含凭据、查询或片段')
  if (kind === 'local') {
    if (
      !['127.0.0.1', '[::1]', 'localhost'].includes(url.hostname) ||
      !['http:', 'https:'].includes(url.protocol)
    )
      throw new Failure('本地推理仅允许本机回环地址')
  } else if (url.protocol !== 'https:') throw new Failure('云端接口需要 HTTPS')
  return { base, model }
}
function limit(value, min = 0) {
  if (!Number.isFinite(value) || value < min || value > 1e10 || (min && !Number.isInteger(value)))
    throw new Failure('请检查额度和单价')
  return value
}
export function configure(raw, previous) {
  if (!raw?.local || !raw?.cloud || typeof raw.enabled !== 'boolean') throw new Failure('请检查模型配置')
  const local = endpoint('local', raw.local),
    cloud = endpoint('cloud', raw.cloud)
  // 更换服务地址时不允许沿用旧密钥。
  for (const [kind, item] of Object.entries({ local, cloud })) {
    const old = previous?.[kind]
    item.key = item.base
      ? parse(raw[kind].key ?? '', 4096) || (old?.base === item.base ? old.key : '')
      : ''
  }
  if (cloud.base && !cloud.key) throw new Failure('请为这个云端地址填写 API Key')
  return {
    revision: randomUUID(),
    enabled: raw.enabled === true,
    local,
    cloud,
    lab: limit(raw.lab, 1),
    individual: limit(raw.individual, 1),
    priceIn: limit(raw.priceIn),
    priceOut: limit(raw.priceOut),
  }
}
export function initialConfig(env) {
  return configure({
    enabled: env.AI_ENABLED !== '0',
    local: {
      base: env.LOCAL_BASE_URL || 'http://127.0.0.1:11434/v1',
      model: env.LOCAL_MODEL || 'qwen3:1.7b',
      key: env.LOCAL_API_KEY,
    },
    cloud: { base: env.CLOUD_BASE_URL || '', model: env.CLOUD_MODEL || '', key: env.CLOUD_API_KEY },
    lab: Number(env.LAB_TOKENS ?? 1000000),
    individual: Number(env.USER_TOKENS ?? 200000),
    priceIn: Number(env.CLOUD_PRICE_IN ?? 0),
    priceOut: Number(env.CLOUD_PRICE_OUT ?? 0),
  })
}
export function describe(config) {
  const safe = ({ base, model, key }) => ({ base, model, hasKey: !!key })
  return { ...config, local: safe(config.local), cloud: safe(config.cloud) }
}
