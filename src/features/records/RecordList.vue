<!-- 日周记录列表。工作台、我的记录、周报共用，通过插槽挂载周总结表单。 -->
<script setup lang="ts">
import { ref } from 'vue'
import {
  CalendarRange,
  ChevronLeft,
  ChevronRight,
  Eye,
  Plus,
  FileText,
  ArrowRight,
} from 'lucide-vue-next'
import { start, weekNo, add } from '../../domain'
import { days, dateLabel } from '../../shared/ui'
import EntryRow from '../../shared/EntryRow.vue'
import { useWorkspace } from '../../stores/workspace'
import { useShell } from '../../stores/shell'
import { useWeek } from '../../stores/week'
import { useEditor } from '../../stores/editor'
import { storeToRefs } from 'pinia'

const { db } = storeToRefs(useWorkspace())
const { today } = useWorkspace()
const { date, home, page, weeklyIssue } = storeToRefs(useShell())
const { toDay, go } = useShell()
const { dates, range, shared, weekRows, history } = storeToRefs(useWeek())
const { review, dayRows } = useWeek()
const { edit } = useEditor()
const tab = ref('日视图')
</script>
<template>
  <section class="card">
    <div class="between weektitle" v-if="!weeklyIssue">
      <h2>
        <CalendarRange class="brand" />{{
          page === '我的周报'
            ? '第 ' + weekNo(date) + ' 周'
            : start(date) === start(today)
              ? '本周记录'
              : '第 ' + weekNo(date) + ' 周记录'
        }}
      </h2>
      <div class="flex switch">
        <button title="上一周" @click="date = add(date, -7)"><ChevronLeft /></button>{{ range
        }}<button title="下一周" @click="date = add(date, 7)"><ChevronRight /></button
        ><button class="tiny" @click="date = today">今天</button>
      </div>
    </div>
    <div class="between toolbar" v-if="!home && !weeklyIssue">
      <div v-if="page === '我的记录'" class="tabs">
        <button v-for="t in ['日视图', '周视图']" :class="{ picked: tab === t }" @click="tab = t">
          {{ t }}
        </button>
      </div>
      <small v-else
        >{{ date.slice(0, 4) }} · {{ shared.length }} 条可分享，{{
          weekRows.length - shared.length
        }}
        条仅自己</small
      >
      <button v-if="page === '我的周报'" class="primary" :disabled="!shared.length" @click="review">
        <Eye />发布预览
      </button>
      <input
        v-else
        class="date"
        aria-label="选择日期"
        type="date"
        :value="date"
        @change="date = ($event.target as HTMLInputElement).value || date"
      />
    </div>
    <div class="week" v-if="home || (page === '我的记录' && tab === '日视图')">
      <button
        v-for="(d, i) in dates"
        :key="d"
        :class="{ current: d === date, today: d === today }"
        :aria-pressed="d === date"
        @click="date = d"
      >
        <span>周{{ days[i] }}</span
        ><b>{{ Number(d.slice(-2)) }}</b
        ><i :class="{ marked: dayRows(d).length }" />
      </button>
    </div>
    <div v-for="d in tab === '周视图' || page === '我的周报' ? dates : [date]" :key="d">
      <div class="between daylabel">
        <h3>
          {{ d === today ? '今日记录' : dateLabel(d) }}<em>{{ dayRows(d).length }}</em>
        </h3>
        <button v-if="home" class="link" @click="toDay(date)">查看全部 <ChevronRight /></button
        ><button v-else class="link" @click="edit(undefined, d)"><Plus />添加记录</button>
      </div>
      <EntryRow
        v-for="e in dayRows(d)"
        :key="e.id"
        :entry="e"
        :projects="db.projects"
        @click="edit(e)"
      />
      <button
        class="empty"
        v-if="!dayRows(d).length && tab === '日视图' && page !== '我的周报'"
        @click="edit(undefined, d)"
      >
        <Plus />为这一天写下第一条记录
      </button>
    </div>
    <slot />
    <button v-if="page !== '我的周报'" class="report-link" @click="go('我的周报')">
      <FileText />{{
        history.some((r) => r.monday === start(date)) ? '周报已发布 · 查看详情' : '整理本周周报'
      }}<ArrowRight />
    </button>
  </section>
</template>
