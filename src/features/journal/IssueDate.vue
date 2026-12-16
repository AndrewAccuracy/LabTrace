<!-- 期刊日期选择器。传入日期、记录和 weekly，通过 v-model 更新所选日期。 -->
<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ChevronLeft, ChevronRight } from 'lucide-vue-next'
import { add, localDate, iso, start, weekday, weekNo, type Entry } from '../../domain'
import { days, dateLabel } from '../../shared/ui'
const selected = defineModel<string>({ required: true })
const props = defineProps<{ today: string; entries: Entry[]; weekly: boolean }>()
const first = (s: string) => s.slice(0, 7) + '-01'
const month = ref(first(selected.value))
watch(selected, (d) => (month.value = first(d)))
function move(delta: number) {
  const d = localDate(month.value)
  d.setMonth(d.getMonth() + delta)
  month.value = iso(d)
}
const label = (s: string) => s.slice(0, 4) + ' 年 ' + Number(s.slice(5, 7)) + ' 月'
const marks = computed(() => new Set(props.entries.map((e) => e.day)))
const monthGrid = computed(() => {
  const d = localDate(month.value)
  d.setMonth(d.getMonth() + 1, 0)
  const grid = Array.from({ length: d.getDate() + weekday(month.value) }, (_, i) =>
    add(start(month.value), i),
  )
  return grid
})
const weeks = computed(() => monthGrid.value.filter((_, i) => i % 7 === 0))
function returnToday() {
  selected.value = props.today
  month.value = first(props.today)
}
function chooseWeek(d: string) {
  const target = add(d, weekday(selected.value))
  selected.value = first(target) === month.value ? target : first(d) === month.value ? d : month.value
}
const mobileDate = computed(() => (props.weekly ? start(selected.value) : selected.value))
const compactDate = (s: string) => s.slice(5).replace('-', '/')
</script>
<template>
  <div class="index-box" :class="{ weeklyIndex: weekly }">
    <button class="big-date" title="回到今天" @click="returnToday">
      <span>{{
        weekly
          ? start(selected) === start(today)
            ? '本周'
            : '所选周次'
          : selected === today
            ? '今天'
            : '所选日期'
      }}</span>
      <strong>{{ weekly ? weekNo(selected) : selected.slice(-2) }}</strong>
      <small>{{
        weekly
          ? add(start(selected), 3).slice(0, 4) + ' 年 · 第 ' + weekNo(selected) + ' 周'
          : label(selected)
      }}</small>
      <small v-if="!weekly">星期{{ days[weekday(selected)] }}</small>
    </button>
    <div class="month">
      <div class="between">
        <button title="上个月" @click="move(-1)"><ChevronLeft :size="15" /></button>
        <strong>{{ label(month) }}</strong>
        <button title="下个月" @click="move(1)"><ChevronRight :size="15" /></button>
      </div>
      <div v-if="weekly" class="issue-weeks">
        <button v-for="d in weeks" :key="d" :aria-pressed="start(selected) === d" @click="chooseWeek(d)">
          <span>第 {{ weekNo(d) }} 周</span>{{ compactDate(d) }} — {{ compactDate(add(d, 6)) }}
        </button>
      </div>
      <div v-else class="month-grid">
        <span v-for="name in days" :key="name">{{ name }}</span>
        <template v-for="d in monthGrid" :key="d">
          <button
            v-if="first(d) === month"
            :title="dateLabel(d) + (marks.has(d) ? ' · 有记录' : '')"
            :aria-pressed="selected === d"
            :class="{ filled: marks.has(d) }"
            @click="selected = d"
          >
            <i />
          </button>
          <span v-else />
        </template>
      </div>
    </div>
  </div>
  <label class="issue-mobile">
    <span>{{ weekly ? '选择周次' : '选择日期' }}</span>
    <strong>{{ weekly ? '第 ' + weekNo(selected) + ' 周 · ' : '' }}{{ mobileDate }}</strong>
    <input
      type="date"
      :aria-label="weekly ? '选择周次' : '选择日期'"
      :value="mobileDate"
      @change="selected = ($event.target as HTMLInputElement).value || selected"
    />
  </label>
</template>
