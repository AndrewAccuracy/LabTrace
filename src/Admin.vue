<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import {
  Plus,
  Search,
  ArrowUpRight,
  Check,
  Copy,
  Ticket,
  UsersRound,
  Sparkles,
  SlidersHorizontal,
  ArrowRight,
} from 'lucide-vue-next'
import { iso, add, people, changeRole, type State } from './core'
import Avatar from './Avatar.vue'
import DeskHeader from './DeskHeader.vue'

const settings = defineModel<State['admin']>({ required: true })
const today = iso(new Date())
const tabs = ['成员与邀请', 'AI 用量', '模型配置']
const tab = ref(tabs[0])
const role = ref('全部身份'),
  query = ref(''),
  inviteRole = ref('学生'),
  copied = ref('')
const count = (role: string) => settings.value.roles.filter((r) => r === role).length
const roster = computed(() =>
  people.map(([name, bio], id) => ({
    name,
    topic: bio.split(' · ')[0],
    id,
    role: settings.value.roles[id],
  })),
)
const teachers = computed(() => roster.value.filter((m) => m.role === '老师'))
const members = computed(() =>
  roster.value.filter(
    (m) =>
      (role.value === '全部身份' || m.role === role.value) &&
      (m.name + m.topic).toLowerCase().includes(query.value.trim().toLowerCase()),
  ),
)
const active = computed(() => settings.value.invites.filter((i) => !i.disabled && i.expires > today))
function invite() {
  settings.value.invites.unshift({
    code: 'DEMO-' + crypto.randomUUID().slice(0, 8).toUpperCase(),
    role: inviteRole.value,
    expires: add(today, 7),
    disabled: false,
  })
}
async function copy(code: string) {
  try {
    await navigator.clipboard.writeText(code)
    copied.value = code
    window.setTimeout(() => (copied.value = ''), 2000)
  } catch {
    copied.value = 'failed'
  }
}
const saved = ref(false)
const config = ref({ ...settings.value.ai })
function save() {
  if (!config.value.model.trim()) return
  settings.value.ai = { ...config.value }
  saved.value = true
}
watch(config, () => (saved.value = false), { deep: true })
const usage = [
  [125420, 32102, 86],
  [98320, 21450, 62],
  [76231, 18210, 51],
  [25610, 3407, 14],
  [40023, 8007, 31],
  [0, 0, 0],
]
const units = (n: number) => n.toLocaleString('zh-CN')
const cost = (i: number, o: number, prices = settings.value.ai) =>
  ((prices.priceIn * i + prices.priceOut * o) / 1000000).toFixed(2)
const total = usage.reduce((a, b) => a.map((v, i) => v + b[i]), [0, 0, 0])
const used = total[0] + total[1]
const percent = computed(() => (100 * used) / settings.value.ai.lab)
</script>
<template>
  <div class="desk admin">
    <DeskHeader>
      <span
        ><b>{{ count('学生') }}</b> 在读学生</span
      ><span
        ><b>{{ count('老师') }}</b> 指导老师</span
      ><span
        ><b>{{ count('已毕业') }}</b> 已毕业</span
      >
    </DeskHeader>
    <div class="desk-bar">
      <div class="section-nav">
        <button
          v-for="(label, i) in tabs"
          :key="label"
          :aria-pressed="tab === label"
          @click="tab = label"
        >
          <component :is="[UsersRound, Sparkles, SlidersHorizontal][i]" :size="16" />{{ label }}
        </button>
      </div>
      <small class="edition"
        >{{ today.slice(0, 4) }} 年 {{ Number(today.slice(5, 7)) }} 月　·　演示数据</small
      >
    </div>
    <div v-if="tab === tabs[0]" class="admin-columns">
      <section>
        <div class="between roster-head">
          <h2>
            成员名册 <em>{{ members.length }}</em>
          </h2>
          <div class="flex">
            <label class="desk-search"
              ><Search :size="15" /><input
                type="search"
                aria-label="搜索成员"
                placeholder="姓名或研究方向"
                v-model="query"
            /></label>
            <select v-model="role" aria-label="筛选身份">
              <option v-for="item in ['全部身份', '学生', '老师', '已毕业']" :key="item">
                {{ item }}
              </option>
            </select>
          </div>
        </div>
        <div class="member-grid column-labels">
          <span>成员 / 研究方向</span><span>身份</span><span>指导老师</span>
        </div>
        <div v-for="m in members" :key="m.id" class="member-grid member-line">
          <div class="flex">
            <Avatar :id="m.id" />
            <div>
              <strong>{{ m.name }}</strong
              ><small>{{ m.topic }}</small>
            </div>
          </div>
          <select
            :value="m.role"
            :aria-label="m.name + '身份'"
            @change="changeRole(settings, m.id, ($event.target as HTMLSelectElement).value)"
          >
            <option>学生</option>
            <option>老师</option>
            <option>已毕业</option>
          </select>
          <select
            v-if="m.role === '学生'"
            v-model="settings.mentors[m.id]"
            :aria-label="m.name + '的指导老师'"
          >
            <option :value="-1">未分配</option>
            <option v-for="t in teachers" :key="t.id" :value="t.id">{{ t.name }}</option></select
          ><small v-else>—</small>
        </div>
        <p class="empty" v-if="!members.length">
          暂无匹配成员
          <button
            class="link"
            @click="
              () => {
                query = ''
                role = '全部身份'
              }
            "
          >
            重置
          </button>
        </p>
        <small class="footnote">变更身份会解除原指导关系。毕业后保留个人档案。</small>
      </section>
      <div class="admin-side">
        <section class="ticket">
          <div class="between">
            <h2>邀请成员</h2>
            <Ticket :size="26" :stroke-width="1.3" />
          </div>
          <p>选择受邀身份，生成 7 天内有效的单次邀请码。</p>
          <div class="invite-controls">
            <select v-model="inviteRole" aria-label="受邀身份">
              <option>学生</option>
              <option>老师</option>
            </select>
            <button class="primary" @click="invite"><Plus :size="16" />生成示例码</button>
          </div>
          <div class="ticket-tear"></div>
          <div class="between">
            <small
              >有效邀请码　<b>{{ active.length }}</b></small
            ><small>仅供演示</small>
          </div>
          <div v-for="i in active" :key="i.code" class="invite-row">
            <div class="between">
              <code>{{ i.code }}</code>
              <button
                class="link"
                :title="copied === i.code ? '已复制' : '复制邀请码'"
                @click="copy(i.code)"
              >
                <Check v-if="copied === i.code" /><Copy v-else />
              </button>
            </div>
            <div class="between">
              <small>{{ i.role }} · {{ i.expires }} 到期</small
              ><button class="link" @click="i.disabled = true">撤销</button>
            </div>
          </div>
          <small v-if="copied === 'failed'">请选中上方示例码复制。</small>
          <details v-if="settings.invites.length > active.length">
            <summary>历史邀请码</summary>
            <small v-for="i in settings.invites.filter((i) => !active.includes(i))" :key="i.code"
              >{{ i.code }} · {{ i.disabled ? '已撤销' : '已到期' }}</small
            >
          </details>
        </section>
        <section class="meter">
          <div class="between">
            <h2>本月 AI 用量</h2>
            <button class="link" @click="tab = tabs[1]">查看明细 <ArrowUpRight /></button>
          </div>
          <div class="meter-body">
            <svg viewBox="0 0 112 112" role="img" :aria-label="percent.toFixed(1) + '% 已用'">
              <circle cx="56" cy="56" r="46" stroke="var(--dim)" stroke-width="9" fill="none" />
              <circle
                cx="56"
                cy="56"
                r="46"
                transform="rotate(-90 56 56)"
                pathLength="100"
                :stroke-dasharray="Math.min(100, percent) + ' 100'"
                stroke="var(--display,var(--brand))"
                stroke-width="9"
                stroke-linecap="round"
                fill="none"
              />
              <text
                x="56"
                y="62"
                text-anchor="middle"
                fill="currentColor"
                :font-size="percent >= 100 ? 15 : 19"
                font-weight="650"
              >
                {{ percent > 999 ? '>999' : percent.toFixed(1) }}%
              </text>
            </svg>
            <div>
              <strong>{{ units(used) }}</strong
              ><small>共 {{ units(settings.ai.lab) }} Token</small>
              <small>预估费用　¥ {{ cost(total[0], total[1]) }}</small>
            </div>
          </div>
        </section>
      </div>
    </div>
    <template v-else-if="tab === tabs[1]">
      <section class="usage-band">
        <div>
          <small>已用 Token</small><strong>{{ units(used) }}</strong>
        </div>
        <div>
          <small>请求次数</small><strong>{{ units(total[2]) }}</strong>
        </div>
        <div>
          <small>预估费用</small><strong>¥ {{ cost(total[0], total[1]) }}</strong>
        </div>
        <div>
          <small>实验室月额度</small><strong>{{ units(settings.ai.lab) }}</strong>
        </div>
      </section>
      <div class="between">
        <h2>成员用量</h2>
        <button class="link" @click="tab = tabs[2]">调整额度 <ArrowRight /></button>
      </div>
      <div class="between usage-key">
        <small>每人每月 {{ units(settings.ai.individual) }} Token</small
        ><small><i /> 输入　<i /> 输出</small>
      </div>
      <div class="usage-line" v-for="([input, output, calls], i) in usage" :key="i">
        <div class="flex">
          <Avatar :id="i" /><strong>{{ people[i][0] }}</strong>
        </div>
        <div class="personal-usage">
          <div>
            <i
              :style="{ width: (100 * input) / Math.max(input + output, settings.ai.individual) + '%' }"
            /><i
              :style="{ width: (100 * output) / Math.max(input + output, settings.ai.individual) + '%' }"
            />
          </div>
          <small
            >输入 {{ units(input) }}　输出 {{ units(output) }}
            <b v-if="input + output >= settings.ai.individual">已达额度</b></small
          >
        </div>
        <small>{{ calls }} 次</small><strong>¥ {{ cost(input, output) }}</strong>
      </div>
    </template>
    <div class="admin-columns" v-else>
      <form @submit.prevent="save">
        <div class="between">
          <h2>AI 服务</h2>
          <label class="flex"><input type="checkbox" v-model="config.enabled" />模拟启用</label>
        </div>
        <label>兼容接口地址<input disabled value="https://example.invalid/v1" /></label>
        <label>API Key<input disabled placeholder="本地演示不接收真实密钥" /></label>
        <label>模型名称<input required v-model.trim="config.model" /></label>
        <h2>配额与单价</h2>
        <div class="fields">
          <label
            >实验室每月 Token<input type="number" min="1" required v-model.number="config.lab"
          /></label>
          <label
            >每人每月 Token<input type="number" min="1" required v-model.number="config.individual"
          /></label>
          <label
            >输入（元 / 百万 Token）<input
              type="number"
              min="0"
              step="any"
              required
              v-model.number="config.priceIn"
          /></label>
          <label
            >输出（元 / 百万 Token）<input
              type="number"
              min="0"
              step="any"
              required
              v-model.number="config.priceOut"
          /></label>
        </div>
        <button class="primary" :disabled="!config.model.trim()">
          {{ saved ? '已保存到本地' : '保存演示配置' }}
        </button>
      </form>
      <section class="paper-inset">
        <h2>费用试算</h2>
        <p>按本月示例用量计算</p>
        <strong class="cost-preview">¥ {{ cost(total[0], total[1], config) }}</strong>
        <p>输入 {{ units(total[0]) }} Token<br />输出 {{ units(total[1]) }} Token</p>
        <hr />
        <small>模型和价格仅用于本地演示。保存后用量页会同步更新，不会发起 API 请求。</small>
      </section>
    </div>
  </div>
</template>
