<!-- 发布确认框。切换读者只影响预览，确认时根据每条记录的权限统一生成快照。 -->
<script setup lang="ts">
import { self } from '../../stores/session'

import { Send } from 'lucide-vue-next'
import { start } from '../../domain'
import { views, access, md } from '../../shared/ui'
import { useWorkspace } from '../../stores/workspace'
import { useShell } from '../../stores/shell'
import { useWeek } from '../../stores/week'
import { storeToRefs } from 'pinia'

const { db } = storeToRefs(useWorkspace())
const { date } = storeToRefs(useShell())
const { preview, reportRows, range } = storeToRefs(useWeek())
const { publish } = useWeek()
</script>
<template>
  <div class="tabs">
    <button
      v-for="v in ['lab', 'mentor'] as const"
      :class="{ picked: preview === v }"
      @click="preview = v"
    >
      {{ views[v] }}视角
    </button>
  </div>
  <small
    >{{ range }}　该视角可见
    {{ reportRows.length }} 条，私密记录不会发布。确认后将同时更新两个视角。</small
  >
  <div v-for="e in reportRows" class="readme">
    <small>{{ e.day }} · {{ access[e.access] }}</small>
    <h3>{{ e.title }}</h3>
    <div class="prose" v-html="md.render(e.body)" />
  </div>
  <template v-if="reportRows.length">
    <div class="prose" v-if="db.summaries[start(date)]">
      <h3>本周总结</h3>
      <div v-html="md.render(db.summaries[start(date)])" />
    </div>
    <div class="prose" v-if="db.plans[start(date)]">
      <h3>下周计划</h3>
      <div v-html="md.render(db.plans[start(date)])" />
    </div>
  </template>
  <small v-if="!reportRows.length">此读者看不到本周内容。</small>
  <small v-if="db.admin.mentors[self] < 0">当前未分配导师，仅导师可见的记录不会分发。</small>
  <button class="primary" @click="publish"><Send />确认发布周报</button>
</template>
