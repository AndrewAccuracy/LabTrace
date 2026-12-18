<!-- 科研助手。先筛选并核对原文，再明确选择推理路径。只有用户采纳才会修改草稿。 -->
<script setup lang="ts">
import { role, online } from '../../stores/session'

import { computed } from 'vue'
import { Sparkles, BookOpen, GraduationCap, LibraryBig } from 'lucide-vue-next'
import DeskArt from '../../shared/DeskArt.vue'
import { people, add, start } from '../../domain'
import { useAI } from '../../stores/ai'
import { useShell } from '../../stores/shell'
import { useAssistant } from './useAssistant'
import { descriptions, sections, tasks, needsQuestion } from './catalog'
import Evidence from './Evidence.vue'
import Result from './Result.vue'

const ai = useAI(),
  shell = useShell()
const {
  task,
  area,
  date,
  teacher,
  teachers,
  student,
  students,
  question,
  privateNotes,
  record,
  route,
  confirmed,
  busy,
  error,
  reply,
  available,
  current,
  single,
  matches,
  sources,
  omitted,
  selected,
  ready,
  localOnly,
  blocked,
  clipped,
  choose,
  switchArea,
  generate,
  adopt,
} = useAssistant()
const tabs = [
  ['personal', '个人科研', BookOpen],
  ['teacher', '教师助手', GraduationCap],
  ['lab', '实验室知识库', LibraryBig],
] as const
const timed = computed(() =>
  ['week', 'month', 'year', 'overview', 'help', 'meeting'].includes(task.value),
)
const period = computed(() =>
  !date.value
    ? '请选择日期'
    : task.value === 'month'
      ? date.value.slice(0, 7)
      : task.value === 'year'
        ? date.value.slice(0, 4) + ' 年'
        : start(date.value) + ' 至 ' + add(start(date.value), 6),
)
const example = computed(() =>
  task.value === 'library'
    ? '我们实验室之前有没有人做过 CLIP 模型的微调？遇到过什么问题？'
    : task.value === 'track'
      ? '长文本的召回率有哪些变化？'
      : '我之前做过哪些 CLIP 实验？',
)
function setDate(event: Event) {
  const input = event.target as HTMLInputElement
  if (input.value) date.value = input.value
  else input.value = date.value
}
const note = computed(() =>
  area.value === 'lab'
    ? '只检索已发布、当前实验室可见的周报。'
    : area.value === 'teacher'
      ? '只读取所指导学生已提交的周报。师生内容请勿直接分享至组会。'
      : task.value === 'week'
        ? '只用本周标为实验室可见的记录，包含未发布内容。'
        : '从自己已保存的记录中选择，默认排除私密记录。',
)
</script>
<template>
  <div class="desk assistant">
    <div class="desk-header">
      <div>
        <p class="kicker">RESEARCH　 /　 LABTRACE</p>
        <h1><span>科研</span>助手</h1>
        <div class="desk-caption">从每日记录出发，回顾实验与研究历程</div>
      </div>
      <DeskArt teaching />
    </div>
    <div class="desk-bar">
      <div class="section-nav">
        <button
          v-for="[id, label, Icon] in tabs.filter(
            (t) => !online || t[0] !== 'teacher' || role === 'teacher',
          )"
          :key="id"
          :aria-pressed="area === id"
          @click="switchArea(id)"
        >
          <component :is="Icon" :size="16" />{{ label }}
        </button>
      </div>
      <button v-if="!online" class="link edition" @click="shell.go('实验室管理')">模型与用量 ↗</button>
    </div>
    <div class="ai-columns" :class="{ library: area === 'lab' }">
      <div v-if="area !== 'lab'" class="ai-tasks">
        <button
          v-for="(key, i) in sections[area]"
          :key="key"
          :aria-pressed="key === task"
          @click="choose(key)"
        >
          <small>0{{ i + 1 }}</small
          >{{ tasks[key][0] }}
        </button>
      </div>
      <div class="ai-body">
        <div class="between">
          <h2>{{ tasks[task][0] }}</h2>
          <small v-if="timed">{{ period }}</small>
        </div>
        <p>{{ descriptions[task] }}</p>
        <div class="ai-fields">
          <template v-if="area === 'teacher'">
            <select v-model="teacher" aria-label="指导老师">
              <option v-for="id in teachers" :key="id" :value="id">{{ people[id][0] }} 老师</option>
            </select>
            <select v-model="student" aria-label="指导学生">
              <option v-if="task !== 'direction'" :value="-1">全部指导学生</option>
              <option v-for="id in students" :key="id" :value="id">{{ people[id][0] }}</option>
            </select>
          </template>
          <label v-if="timed"
            >选择日期　<input type="date" :value="date" required @change="setDate"
          /></label>
          <label v-if="area === 'personal' && task !== 'week'"
            ><input type="checkbox" v-model="privateNotes" /> 包含私密记录</label
          >
          <select
            v-if="single"
            aria-label="选择记录"
            :value="current?.id"
            @change="record = ($event.target as HTMLSelectElement).value"
          >
            <option v-for="s in available" :key="s.id" :value="s.id">
              {{ s.data.date }} · {{ s.data.title }}
            </option>
          </select>
        </div>
        <template v-if="needsQuestion(task)">
          <textarea
            rows="2"
            aria-label="科研问题"
            maxlength="600"
            v-model="question"
            placeholder="输入问题，尽量带上项目名或技术关键词"
          />
          <button v-if="!question" class="link ai-example" @click="question = example">
            试试「{{ example }}」
          </button>
        </template>
        <small>{{ note }}</small>
        <small v-if="needsQuestion(task) && question.trim() && matches.length"
          >按关键词相关度最多列出 12 条记录。</small
        >
        <small v-if="area === 'teacher' && timed && student === -1"
          >本周有材料的学生 {{ new Set(matches.map((s) => s.entry.author)).size }} /
          {{ students.length }} 人</small
        >
        <small v-if="sources.some((s) => s.data.body.endsWith('…（节选）'))"
          >部分长文仅使用节选，请展开材料核对。</small
        >
        <Evidence
          v-if="matches.length"
          :matches="matches"
          :sources="sources"
          :single="single"
          v-model:omitted="omitted"
        />
        <p v-else class="ai-hint">
          {{
            needsQuestion(task)
              ? question.trim()
                ? '未找到相关记录。请换个关键词，或检查周报是否已发布。'
                : '输入问题后，将按关键词检索至多 12 条相关原文。'
              : '当前范围内没有可用记录，请检查日期或记录的可见范围。'
          }}
        </p>
        <p v-if="selected.length > sources.length" class="ai-hint">
          按时间均匀抽取 {{ sources.length }} 条，另有
          {{ selected.length - sources.length }} 条未纳入。可以取消勾选以缩小范围。
        </p>
        <p v-if="clipped" role="alert">正文超过 6,000 字，请拆分记录后再试。</p>
        <div class="ai-fields ai-run">
          <select v-model="route" aria-label="处理方式">
            <option value="offline">离线摘录</option>
            <option value="local" :disabled="!ready">本地模型 {{ ai.config?.local.model }}</option>
            <option value="cloud" :disabled="!ready || localOnly || !ai.config?.cloud.base">
              云端 API {{ ai.config?.cloud.model }}
            </option>
          </select>
          <button class="primary" :disabled="blocked" @click="generate">
            <Sparkles :size="16" />{{ busy ? '处理中…' : route === 'offline' ? '整理摘录' : '生成结果' }}
          </button>
        </div>
        <small v-if="route === 'offline'"
          >仅在浏览器排列原句、提取关键词或清理空格，不调用模型。{{
            !ai.config
              ? '运行 npm run ai 后从本机服务打开即可使用模型。'
              : !ready
                ? '管理员已暂停模型。'
                : ''
          }}</small
        >
        <small v-else-if="route === 'local'"
          >{{
            online
              ? '材料将交给实验室服务器上的模型，失败不会转发。'
              : '材料交给本地模型处理，失败不会转发。'
          }}{{
            localOnly
              ? '教师任务或受限材料仅允许本地处理。'
              : !ai.config?.cloud.base
                ? '管理员可配置云端 API。'
                : ''
          }}</small
        >
        <label v-else class="ai-hint"
          ><input type="checkbox" v-model="confirmed" /> 我已核对材料且有权将本次问题和
          {{ sources.length }} 条材料（含姓名与项目）发送至 {{ ai.config?.cloud.base }} ·
          {{ ai.config?.cloud.model }}</label
        >
        <p v-if="error" role="alert">{{ error }}</p>
        <Result v-if="reply" :reply="reply" :sources="sources" :task="task" @adopt="adopt" />
      </div>
    </div>
  </div>
</template>
