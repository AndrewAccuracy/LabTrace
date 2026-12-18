<!-- 经典版工作台顶部。展示日期、问候和今日记录入口。 -->
<script setup lang="ts">
import { self } from '../../stores/session'
import { people } from '../../domain'
import { CalendarDays, Plus } from 'lucide-vue-next'
import { weekNo } from '../../domain'
import { dateLabel } from '../../shared/ui'
import Landscape from './Landscape.vue'
import { useWorkspace } from '../../stores/workspace'
import { useEditor } from '../../stores/editor'

const { today } = useWorkspace()
const { edit } = useEditor()
const time = new Date().getHours(),
  greeting =
    time < 6 ? '夜深了' : time < 12 ? '上午好' : time < 14 ? '中午好' : time < 18 ? '下午好' : '晚上好'
</script>
<template>
  <section class="hero">
    <Landscape />
    <div class="greeting">
      <h1>{{ greeting }}，{{ people[self][0] }}</h1>
      <div class="flex">
        <CalendarDays :size="16" />{{ today.slice(0, 4) }}年{{ dateLabel(today) }} <span>·</span> 第
        {{ weekNo(today) }} 周
      </div>
    </div>
    <button class="primary write" @click="edit(undefined, today)"><Plus />写记录</button>
  </section>
</template>
