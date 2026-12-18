<!-- 名册与邀请。通过 changeRole 维护指导关系，邀请码只在本地演示。 -->
<script setup lang="ts">
import { identifier } from '../../stores/session'

import { ref, computed } from 'vue'
import { Plus, Search, ArrowUpRight, Ticket, Check, Copy } from 'lucide-vue-next'
import { people, iso, add, changeRole, type State } from '../../domain'
import Avatar from '../../shared/Avatar.vue'
import { units, useMeter } from './usage'

const settings = defineModel<State['admin']>({ required: true })
const emit = defineEmits<{ usage: [] }>()
const today = iso(new Date())
const role = ref('全部身份'),
  query = ref(''),
  inviteRole = ref('学生'),
  copied = ref('')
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
    code: 'DEMO-' + identifier().slice(0, 8).toUpperCase(),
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
const { meter, used } = useMeter(settings)
const percent = computed(() => (100 * used.value) / meter.value.limits.lab)
</script>
<template>
  <div class="admin-columns">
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
          <button class="link" @click="emit('usage')">查看明细 <ArrowUpRight /></button>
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
            ><small>共 {{ units(meter.limits.lab) }} Token</small>
            <small>预估费用　¥ {{ meter.price() }}</small>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>
