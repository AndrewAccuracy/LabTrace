<!-- 实验室公开动态。首页只列最近四份，周报广场列出所有可见发布。 -->
<script setup lang="ts">
import { useAI } from '../../stores/ai'
const ai = useAI()
import { Activity, ChevronRight } from 'lucide-vue-next'
import { iso, weekNo, people } from '../../domain'
import Avatar from '../../shared/Avatar.vue'
import { useWorkspace } from '../../stores/workspace'
import { useShell } from '../../stores/shell'
import { useReading } from '../../stores/reading'
import { storeToRefs } from 'pinia'

const { db } = storeToRefs(useWorkspace())
const { home } = storeToRefs(useShell())
const { go } = useShell()
const { feed } = storeToRefs(useReading())
const { readReport } = useReading()
</script>
<template>
  <section class="card">
    <div class="between">
      <h2><Activity class="brand" />{{ home ? '实验室动态' : '已发布的公开记录' }}</h2>
      <button class="link" v-if="home" @click="go('周报广场')">查看全部 <ChevronRight /></button>
      <button v-else class="link" @click="ai.open('library')">实验室知识库 <ChevronRight /></button>
    </div>
    <button
      v-for="r in feed.slice(0, home ? 4 : undefined)"
      :key="r.entries[0].id"
      class="row event"
      @click="readReport(r.entries[0].id)"
    >
      <template v-for="e in r.entries.slice(0, 1)">
        <Avatar :id="e.author" /><span class="fill"
          ><strong
            >{{ people[e.author][0] }} <span>{{ e.star ? '标记了里程碑' : '发布了周报' }}</span>
            <b>·</b> {{ db.projects[e.projects[0]]?.name || '个人记录' }}</strong
          ><small>{{ e.title }}</small></span
        >
        <small>{{
          home
            ? iso(new Date(r.published)).slice(5).replace('-', ' 月 ') + ' 日'
            : '第 ' + weekNo(e.day) + ' 周'
        }}</small></template
      >
    </button>
  </section>
</template>
