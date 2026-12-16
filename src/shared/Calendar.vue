<!-- 近 18 周的记录日历。传入当前读者可见的 rows，通过 pick 返回日期。 -->
<script setup lang="ts">
import { computed } from 'vue'
import { add, start, type Entry, type Mode } from '../domain'
const props = defineProps<{ today: string; mode: Mode; rows: Entry[] }>()
defineEmits<{ pick: [s: string] }>()
const grid = computed(() => {
  const counts = new Map<string, number>()
  for (const e of props.rows) counts.set(e.day, (counts.get(e.day) || 0) + 1)
  return Array.from({ length: 18 }, (_, i) => {
    const monday = add(start(props.today), (i - 17) * 7)
    const month = Number(monday.slice(5, 7))
    return {
      month: Number(monday.slice(-2)) <= 7 ? month + '月' : '',
      days: Array.from({ length: 7 }, (_, j) => {
        const day = add(monday, j),
          count = counts.get(day) || 0
        return { day, count, level: count ? (props.mode === '单色' ? 3 : Math.min(4, count)) : 0 }
      }),
    }
  })
})
</script>
<template>
  <div v-if="mode === '隐藏'" class="empty">记录日历已隐藏</div>
  <div v-else class="heat">
    <div class="scale"><span></span><span>一</span><span>三</span><span>五</span><span>日</span></div>
    <div v-for="col in grid" :key="col.days[0].day" class="column">
      <span>{{ col.month }}</span>
      <button
        v-for="d in col.days"
        :key="d.day"
        :disabled="d.day > today"
        :class="'cell l' + d.level"
        :title="d.day + ' · ' + d.count + ' 条记录'"
        @click="$emit('pick', d.day)"
      />
    </div>
  </div>
</template>
