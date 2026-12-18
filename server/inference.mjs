/** 推理调用与配额。只使用管理员配置的端点，拒绝自动跳转、静默重试及本地失败后转云。 */
import { tasks, messages, cloudAllowed, singleEntry, needsQuestion } from '../src/features/ai/catalog.ts'
import { Failure } from './config.mjs'
import { people } from '../src/domain/members.ts'

const maxTokens = 1200
const estimate = (s) => Math.ceil(Buffer.byteLength(s) / 2)
function clean(raw) {
  const { task, actor, documents, question } = raw
  if (
    typeof task !== 'string' ||
    !Object.hasOwn(tasks, task) ||
    !Number.isInteger(actor) ||
    !people[actor] ||
    typeof question !== 'string' ||
    question.length > 600 ||
    (needsQuestion(task) && !question.trim()) ||
    !Array.isArray(documents) ||
    !documents.length ||
    documents.length > (singleEntry(task) ? 1 : 40)
  )
    throw new Failure('任务或材料不完整')
  return {
    actor,
    task,
    question,
    documents: documents.map((d) => {
      const { date, author, title, project, body, access } = d ?? {}
      if (
        ![date, author, title, project, body].every((v) => typeof v === 'string') ||
        !['private', 'mentor', 'lab'].includes(access)
      )
        throw new Failure('请检查来源格式')
      if (access === 'private' && ['overview', 'help', 'meeting', 'track', 'direction'].includes(task))
        throw new Failure('教师任务禁止使用私人材料')
      if (['week', 'library'].includes(task) && access !== 'lab')
        throw new Failure('这项任务仅使用实验室公开范围的材料')
      return { author, date, project, title, body, access }
    }),
  }
}
export function monthOf(date = new Date()) {
  return new Date(date.getTime() + 8 * 3600000).toISOString().slice(0, 7)
}
export async function infer(config, raw, usage, send = fetch) {
  if (!config.enabled) throw new Failure('管理员已暂停模型调用')
  const { route, confirmed, revision } = raw
  if (!['local', 'cloud'].includes(route) || config.revision !== revision)
    throw new Failure('服务配置已更新，请刷新并重新核对发送范围')
  const request = clean(raw)
  if (route === 'cloud' && (!cloudAllowed(request) || confirmed !== true))
    throw new Failure('云端仅处理已确认的实验室可见材料', 403)
  const target = config[route]
  if (!target.base) throw new Failure('该服务还没有配置')
  const prompt = messages(request)
  const input = estimate(JSON.stringify(prompt))
  const reserve = input + maxTokens
  if (input > 14500) throw new Failure('材料过长，请减少选择的记录')
  const total = (rows) => rows.reduce((sum, r) => sum + r.input + r.output, 0)
  if (
    total(usage) + reserve > config.lab ||
    total(usage.filter((r) => r.actor === request.actor)) + reserve > config.individual
  )
    throw new Failure('本月剩余额度不足，请减少材料或调整额度', 429)
  let data
  try {
    const response = await send(target.base + '/chat/completions', {
      method: 'POST',
      redirect: 'error',
      signal: AbortSignal.timeout(120000),
      headers: {
        'Content-Type': 'application/json',
        ...(target.key ? { Authorization: 'Bearer ' + target.key } : {}),
      },
      body: JSON.stringify({
        model: target.model,
        messages: prompt,
        temperature: 0.2,
        max_tokens: maxTokens,
        stream: false,
      }),
    })
    if (!response.ok)
      throw new Failure('模型返回 HTTP ' + response.status + '，请检查接口、模型及凭据', 502)
    data = await response.json()
  } catch (e) {
    if (e instanceof Failure) throw e
    throw new Failure(
      (route === 'local' ? '本地' : '云端') + '模型连接失败或超时，请检查服务。未切换其他模型。',
      502,
    )
  }
  const text =
    typeof data?.choices?.[0]?.message?.content === 'string'
      ? data.choices[0].message.content.replace(/<think>[\s\S]*?<\/think>/g, '').trim()
      : ''
  if (!text || text.startsWith('<think>'))
    throw new Failure('模型未返回可用正文，请减少材料后重新生成', 502)
  const u = data.usage
  const exact = [u?.prompt_tokens, u?.completion_tokens].every((n) => Number.isSafeInteger(n) && n >= 0)
  const row = {
    month: monthOf(),
    actor: request.actor,
    task: request.task,
    route,
    model: target.model,
    input: exact ? u.prompt_tokens : input,
    output: exact ? u.completion_tokens : estimate(text),
    estimated: !exact,
  }
  return {
    text,
    usage: {
      ...row,
      cost: route === 'local' ? 0 : (row.input * config.priceIn + row.output * config.priceOut) / 1e6,
    },
  }
}
