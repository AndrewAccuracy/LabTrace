<!-- 周总结与计划。按当前周一保存两段草稿，在发布前提醒检查可见范围。 -->
<script setup lang="ts">
import { online, api } from '../../stores/session'

import { useAI } from '../../stores/ai'
const ai = useAI()
import { Eye } from 'lucide-vue-next'
import { start } from '../../domain'
import { useWorkspace } from '../../stores/workspace'
import { useShell } from '../../stores/shell'
import { useWeek } from '../../stores/week'
import { storeToRefs } from 'pinia'

const { db } = storeToRefs(useWorkspace())
const { date } = storeToRefs(useShell())
const { shared } = storeToRefs(useWeek())
const { review } = useWeek()
const workspace = useWorkspace()
function persist() {
  if (!online) return
  const week = start(date.value)
  void api('draft', {
    week,
    summary: db.value.summaries[week] || '',
    plan: db.value.plans[week] || '',
  }).catch((e) => (workspace.warning = e.message))
}
</script>
<template>
  <div class="weekly">
    <div class="between">
      <h3>本周总结</h3>
      <button class="link" @click="ai.open('week', { date })">AI 整理周报</button>
    </div>
    <textarea
      @change="persist"
      v-model="db.summaries[start(date)]"
      aria-label="本周总结"
      rows="3"
      placeholder="回顾这周的进展和问题（Markdown）"
    />
    <h3>下周计划</h3>
    <textarea
      @change="persist"
      v-model="db.plans[start(date)]"
      aria-label="下周计划"
      rows="3"
      placeholder="接下来想解决什么？"
    />
    <small>这两段会随周报发给所有能阅读该周报的人。仅自己可见的内容请写在私密记录中。</small>
    <button class="outline" v-if="shared.length" @click="review"><Eye />预览并发布</button>
    <small v-else>请先添加一条导师或实验室可见的记录。</small>
  </div>
</template>
