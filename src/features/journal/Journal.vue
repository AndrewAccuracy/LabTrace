<!-- 期刊版首页与周报页头。用 v-model 同步日期，weekly 切换周视图。 -->
<script setup lang="ts">
import { computed } from 'vue'
import { ArrowUpRight, ArrowRight, Plus, ChevronLeft, ChevronRight, PenLine, Eye } from 'lucide-vue-next'
import { add, start, weekNo, visible, type Entry, type Project } from '../../domain'
import { access, locks, md } from '../../shared/ui'
import IssueDate from './IssueDate.vue'
const date = defineModel<string>({ required: true })
const props = defineProps<{
  today: string
  entries: Entry[]
  projects: Project[]
  weekly: boolean
  range: string
  weekRows: Entry[]
  published: boolean
}>()
defineEmits<{
  write: []
  edit: [e: Entry]
  page: [name: '我的周报' | '我的记录' | '项目空间']
  project: [id: number]
  create: []
  review: []
}>()
const daily = computed(() => props.weekRows.filter((e) => e.day === date.value))
const projectCount = computed(() => new Set(daily.value.flatMap((e) => e.projects)).size)
const tags = computed(() => new Set(daily.value.flatMap((e) => e.tags)).size)
const currentWeek = computed(() => start(date.value) === start(props.today))
const currentDay = computed(() => date.value === props.today)
const shareable = computed(() => visible(props.weekRows, 'mentor').length)
function excerpt(body: string) {
  const doc = new DOMParser().parseFromString(md.render(body), 'text/html')
  doc.querySelectorAll('h1,h2,h3,h4,h5,h6').forEach((h) => h.remove())
  return doc.querySelector('p')?.textContent || doc.body.textContent || body
}
</script>
<template>
  <section class="issue">
    <div class="issue-heading">
      <p class="kicker" v-if="weekly">
        WEEKLY　/　{{ add(start(date), 3).slice(0, 4) }} 年 第 {{ weekNo(date) }} 周
      </p>
      <p class="kicker" v-else>DAILY　/　{{ date.replaceAll('-', ' · ') }}</p>
      <h1 v-if="weekly"><span>我的</span>周报</h1>
      <h1 v-else>
        <span>{{ currentDay ? '今日' : '当日' }}</span
        >手记
      </h1>
      <div class="issue-actions">
        <button class="primary" @click="$emit('write')"><PenLine :size="16" />写记录</button>
        <button v-if="weekly" class="jump" :disabled="!shareable" @click="$emit('review')">
          <Eye :size="17" />发布预览
        </button>
        <button v-else class="jump" @click="$emit('page', '我的周报')">
          {{ published ? '查看周报' : currentWeek ? '整理本周周报' : '整理当周周报'
          }}<ArrowRight :size="16" />
        </button>
      </div>
    </div>
    <IssueDate v-model="date" :entries="entries" :today="today" :weekly="weekly" />
  </section>
  <div class="issue-stats between">
    <div class="counts" v-if="!weekly">
      <span
        ><b>{{ daily.length }}</b> 条记录</span
      >
      <span
        ><b>{{ projectCount }}</b> 个项目</span
      >
      <span
        ><b>{{ tags }}</b> 个标签</span
      >
    </div>
    <div class="counts" v-else>
      <span
        ><b>{{ weekRows.length }}</b> 条记录</span
      >
      <span
        ><b>{{ shareable }}</b> 条可分享</span
      >
      <span
        ><b>{{ weekRows.length - shareable }}</b> 条仅自己</span
      >
    </div>
    <div class="week-links">
      <button v-if="!currentDay" class="jump" @click="date = today">今天</button>
      <button title="上一周" @click="date = add(date, -7)"><ChevronLeft :size="15" /></button>
      <span
        >第 {{ weekNo(date) }} 周<span class="issue-range">　{{ range }}</span></span
      >
      <button title="下一周" @click="date = add(date, 7)"><ChevronRight :size="15" /></button>
    </div>
  </div>
  <div v-if="!weekly" class="digest">
    <section class="lead">
      <div class="between">
        <h2>记录摘要</h2>
        <button class="link" @click="$emit('page', '我的记录')">查看全部 <ArrowUpRight /></button>
      </div>
      <button v-for="e in daily.slice(0, 3)" :key="e.id" class="note" @click="$emit('edit', e)">
        <strong>{{ e.title }}</strong>
        <span>{{ excerpt(e.body) }}</span>
        <small
          >{{ e.time }}　·　{{ e.projects.map((i) => projects[i].name).join('、') || '个人记录' }}
          <component :is="locks[e.access]" :aria-label="access[e.access]" :size="13"
        /></small>
      </button>
      <button v-if="!daily.length" class="empty" @click="$emit('write')">
        <Plus />为这一天写下第一条记录
      </button>
    </section>
    <section class="briefs">
      <div class="between">
        <h2>项目速览</h2>
        <button class="link" @click="$emit('create')"><Plus />新建项目</button>
      </div>
      <button class="brief" v-for="(p, i) in projects.slice(0, 3)" :key="i" @click="$emit('project', i)">
        <strong>{{ p.name }} <ArrowUpRight :size="14" /></strong>
        <span>{{
          entries.find((e) => e.projects.includes(i) && e.day <= date)?.title ||
          p.description ||
          '查看项目进展'
        }}</span>
      </button>
      <button class="link all-projects" @click="$emit('page', '项目空间')">
        全部项目 <ArrowRight />
      </button>
    </section>
  </div>
</template>
