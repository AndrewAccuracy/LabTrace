<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  CheckCheck,
  History,
  LockKeyhole,
  MessageSquareText,
  Send,
  CalendarDays,
  BookOpenText,
} from 'lucide-vue-next'
import Avatar from './Avatar.vue'
import DeskHeader from './DeskHeader.vue'
import {
  people,
  supervised,
  mentorReports,
  reviewKey,
  start,
  add,
  weekNo,
  iso,
  type State,
  type Report,
} from './core'
import { md, dateLabel } from './ui'
const props = defineProps<{ db: State; today: string }>()
const emit = defineEmits<{ admin: []; notify: [s: string] }>()
const teachers = computed(() => props.db.admin.roles.flatMap((r, i) => (r === '老师' ? [i] : [])))
const teacher = ref(teachers.value.includes(3) ? 3 : (teachers.value[0] ?? -1))
const students = computed(() => supervised(props.db.admin, teacher.value))
const reports = computed(() => mentorReports(props.db, teacher.value))
const current = start(props.today)
const monday = ref(reports.value[0]?.monday ?? current)
const short = (s: string) => s.slice(5).replace('-', '.')
const filters = ['全部', '待批阅', '已批阅', '未提交']
const filter = ref('全部')
const selected = ref(-1)
const past = ref(false)
const editing = ref(false)
const status = (r?: Report) =>
  !r ? '未提交' : props.db.reviews[reviewKey(teacher.value, r)] ? '已批阅' : '待批阅'
const roster = computed(() =>
  students.value
    .map((id) => {
      const report = reports.value.find((r) => r.author === id && r.monday === monday.value)
      return { id, report, status: status(report) }
    })
    .sort((a, b) => filters.indexOf(a.status) - filters.indexOf(b.status)),
)
const count = (s: string) => roster.value.filter((m) => s === '全部' || m.status === s).length
const filtered = computed(() =>
  roster.value.filter((s) => filter.value === '全部' || s.status === filter.value),
)
const student = computed(() => filtered.value.find((s) => s.id === selected.value) ?? filtered.value[0])
const report = computed(() => student.value?.report)
const history = computed(() => reports.value.filter((r) => r.author === student.value?.id))
const key = computed(() => (report.value ? reviewKey(teacher.value, report.value) : ''))
const done = computed(() => props.db.reviews[key.value])
const draft = computed({
  get: () => props.db.reviewDrafts[key.value] ?? done.value?.text ?? '',
  set: (text: string) => {
    props.db.reviewDrafts[key.value] = text
  },
})
const reviewPane = ref<HTMLElement>()
function focusPane() {
  if (window.innerWidth <= 760) reviewPane.value?.scrollIntoView({ block: 'start' })
}
function choose(id: number) {
  selected.value = id
  past.value = false
  focusPane()
}
function nextReview() {
  selected.value = roster.value[0].id
  past.value = false
  reviewPane.value?.scrollIntoView({ block: 'start' })
}
function selectFilter(f: string) {
  filter.value = f
  selected.value = -1
  past.value = false
}
function changeWeek(d: string, id = -1) {
  monday.value = start(d)
  filter.value = '全部'
  selected.value = id
  past.value = false
}
function finish() {
  if (!report.value) return
  const id = report.value.author
  props.db.reviews[key.value] = {
    teacher: teacher.value,
    text: draft.value.trim(),
    at: new Date().toISOString(),
  }
  delete props.db.reviewDrafts[key.value]
  editing.value = false
  filter.value = '全部'
  selected.value = id
  emit('notify', done.value?.text ? '反馈已保存到本地周报' : '已标记为已批阅')
}
function cancel() {
  delete props.db.reviewDrafts[key.value]
  editing.value = false
}
watch(key, () => (editing.value = false))
watch(teacher, () => changeWeek(reports.value[0]?.monday ?? current))
</script>
<template>
  <div class="desk teacher">
    <DeskHeader teaching>
      <select v-if="teachers.length > 1" v-model="teacher" aria-label="切换指导老师">
        <option v-for="id in teachers" :key="id" :value="id">{{ people[id][0] }} 老师</option>
      </select>
      <span v-else-if="teacher >= 0">{{ people[teacher][0] }} 老师</span>
      <span
        >指导 <b>{{ students.length }}</b> 名学生</span
      >
    </DeskHeader>
    <div class="desk-bar teacher-week">
      <div class="week-browser">
        <button title="上一周" @click="changeWeek(add(monday, -7))"><ChevronLeft /></button>
        <div>
          <b>第 {{ weekNo(monday) }} 周</b
          ><small>{{ monday.slice(0, 4) }}.{{ short(monday) }} — {{ short(add(monday, 6)) }}</small>
        </div>
        <button title="下一周" @click="changeWeek(add(monday, 7))"><ChevronRight /></button>
        <button class="link" v-if="current !== monday" @click="changeWeek(current)">本周</button>
      </div>
      <div class="week-progress">
        <small
          >已提交 <strong>{{ students.length - count('未提交') }} / {{ students.length }}</strong></small
        >
        <div class="segments" aria-hidden="true">
          <i v-for="s in roster" :key="s.id" :class="{ filled: s.report }" />
        </div>
        <small
          >已批阅 <strong>{{ count('已批阅') }}</strong></small
        >
      </div>
    </div>
    <div v-if="!students.length" class="empty">
      当前没有绑定的学生 <button class="link" @click="emit('admin')">管理指导关系 <ArrowRight /></button>
    </div>
    <div v-else class="teacher-columns">
      <section class="inbox">
        <div class="between">
          <h2>学生周报</h2>
          <small>{{ count('待批阅') }} 份待批阅</small>
        </div>
        <div class="inbox-filter">
          <button v-for="f in filters" :key="f" :aria-pressed="filter === f" @click="selectFilter(f)">
            {{ f }}
          </button>
        </div>
        <div class="student-list">
          <button
            v-for="s in filtered"
            :key="s.id"
            class="student"
            :aria-pressed="student?.id === s.id"
            @click="choose(s.id)"
          >
            <Avatar :id="s.id" />
            <span class="fill"
              ><strong>{{ people[s.id][0] }}</strong
              ><small>{{ people[s.id][1].split(' · ')[0] }}</small></span
            >
            <small class="review-status" :data-status="s.status">{{ s.status }}</small>
          </button>
        </div>
      </section>
      <section class="read-report" ref="reviewPane">
        <div v-if="!student" class="empty">本周没有{{ filter }}的周报</div>
        <template v-else>
          <div class="between byline">
            <div class="flex">
              <Avatar :id="student.id" />
              <div>
                <h2>{{ people[student.id][0] }}</h2>
                <small>{{ people[student.id][1] }}</small>
              </div>
            </div>
            <button class="link" @click="past = !past">
              <template v-if="past"><ArrowLeft />返回周报</template
              ><template v-else><History />历周进展</template>
            </button>
          </div>
          <template v-if="past">
            <button
              class="history-line"
              v-for="item in history"
              :key="item.monday"
              @click="changeWeek(item.monday, student.id)"
            >
              <small>{{ item.monday }}　·　第 {{ weekNo(item.monday) }} 周　·　{{ status(item) }}</small>
              <strong>{{ item.summary || item.entries[0].title }}</strong>
              <span v-if="db.reviews[reviewKey(teacher, item)]?.text"
                >反馈　{{ db.reviews[reviewKey(teacher, item)].text }}</span
              >
              <ChevronRight />
            </button>
            <p v-if="!history.length" class="empty">暂无可见的历史周报</p>
          </template>
          <template v-else-if="report">
            <div class="review-meta">
              <CalendarDays :size="15" />{{ iso(new Date(report.published)) }} 发布　·　{{
                report.entries.length
              }}
              条记录
              <span class="review-status" :data-status="student.status">{{ student.status }}</span>
            </div>
            <div v-if="report.summary" class="overview">
              <h3>本周总结</h3>
              <div class="prose" v-html="md.render(report.summary)" />
            </div>
            <article
              v-for="e in report.entries"
              :key="e.id"
              :class="{ confidential: e.access === 'mentor' }"
            >
              <small class="flex wrapline"
                ><span>{{ dateLabel(e.day) }}</span>
                <span v-if="e.projects.length"
                  >/　{{ e.projects.map((i) => db.projects[i]?.name).join('、') }}</span
                >
                <span class="flex" v-if="e.access === 'mentor'"
                  ><LockKeyhole :size="13" />仅师生可见</span
                >
              </small>
              <h3>{{ e.title }}</h3>
              <div class="prose" v-html="md.render(e.body)" />
            </article>
            <div v-if="report.plan" class="next-plan">
              <h3>下周计划</h3>
              <div class="prose" v-html="md.render(report.plan)" />
            </div>
            <div class="review-form">
              <div class="between">
                <h3><MessageSquareText :size="18" />导师反馈</h3>
                <small>仅师生可见</small>
              </div>
              <template v-if="!done || editing || db.reviewDrafts[key] != null">
                <textarea
                  aria-label="导师反馈"
                  v-model="draft"
                  rows="3"
                  placeholder="写下建议、想追问的问题，或下次组会要讨论的内容…"
                />
                <div class="between wrapline">
                  <small>{{ db.reviewDrafts[key] != null ? '草稿已暂存' : '仅在本机模拟批阅' }}</small>
                  <div class="flex">
                    <button v-if="done" class="link" @click="cancel">取消修改</button>
                    <button class="primary" @click="finish" :disabled="!!done?.text && !draft.trim()">
                      <template v-if="draft.trim()"><Send :size="15" />保存反馈</template
                      ><template v-else><CheckCheck :size="16" />标记已批阅</template>
                    </button>
                  </div>
                </div>
              </template>
              <template v-else>
                <p>{{ done.text || '已批阅，未留文字反馈。' }}</p>
                <div class="between">
                  <small>{{ iso(new Date(done.at)) }} · 本地批阅</small
                  ><button class="link" @click="editing = true">
                    {{ done.text ? '修改反馈' : '补充反馈' }}
                  </button>
                </div>
              </template>
            </div>
            <button class="next-review" v-if="count('待批阅') && done" @click="nextReview">
              下一份待批阅 <ArrowRight :size="16" />
            </button>
          </template>
          <div class="waiting" v-else>
            <BookOpenText :size="36" />
            <h3>本周尚未提交</h3>
            <p>学生主动发布后，周报会出现在这里。</p>
            <button class="link" @click="past = true">回看历周进展 <ArrowRight /></button>
          </div>
        </template>
      </section>
    </div>
  </div>
</template>
