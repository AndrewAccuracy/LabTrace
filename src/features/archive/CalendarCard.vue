<!-- 工作台个人日历。点日期进入当日记录，隐藏模式下本人仍可查看单色日历。 -->
<script setup lang="ts">
import { self } from '../../stores/session'

import { CalendarDays, SlidersHorizontal, ArrowUpRight } from 'lucide-vue-next'
import Calendar from '../../shared/Calendar.vue'
import { useWorkspace } from '../../stores/workspace'
import { useShell } from '../../stores/shell'
import { storeToRefs } from 'pinia'

const { db, own } = storeToRefs(useWorkspace())
const { today } = useWorkspace()
const { toDay, profile, show } = useShell()
</script>
<template>
  <section class="card calcard">
    <div class="between">
      <h2><CalendarDays class="brand" />记录日历</h2>
      <button class="bare" title="日历设置" @click="show('个人设置')">
        <SlidersHorizontal :size="16" />
      </button>
    </div>
    <Calendar :mode="db.mode === '隐藏' ? '单色' : db.mode" :rows="own" :today="today" @pick="toDay" />
    <div class="between">
      <small>{{ db.mode === '隐藏' ? '仅本人可见' : '近 18 周' }}</small
      ><button class="link" @click="profile(self)">成长档案 <ArrowUpRight /></button>
    </div>
  </section>
</template>
