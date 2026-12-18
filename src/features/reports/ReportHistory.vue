<!-- 学生的发布历史。展开一周查看各版本反馈，点击记录只读查看快照。 -->
<script setup lang="ts">
import { self } from '../../stores/session'

import { feedbackFor, people, add, weekNo } from '../../domain'
import { md } from '../../shared/ui'
import EntryRow from '../../shared/EntryRow.vue'
import { useWorkspace } from '../../stores/workspace'
import { useWeek } from '../../stores/week'
import { useEditor } from '../../stores/editor'
import { storeToRefs } from 'pinia'

const { db } = storeToRefs(useWorkspace())
const { history } = storeToRefs(useWeek())
const { edit } = useEditor()
</script>
<template>
  <section class="card">
    <h2>已发布周报</h2>
    <details v-for="r in history" :key="r.monday">
      <summary>
        {{ r.monday }} 至 {{ add(r.monday, 6) }}　·　第 {{ weekNo(r.monday) }} 周
        <span v-if="feedbackFor(db, r).length" class="brand">　·　已批阅</span>
      </summary>
      <div
        v-for="revision in db.reports
          .filter((v) => v.author === self && v.monday === r.monday)
          .reverse()"
        :key="revision.published"
      >
        <div class="teacher-note" v-for="feedback in feedbackFor(db, revision)" :key="feedback.teacher">
          <strong>{{ people[feedback.teacher][0] }} · 导师反馈</strong>
          <small
            >{{ revision.published === r.published ? '当前发布版' : '历史发布版' }} ·
            {{ new Date(revision.published).toLocaleString('zh-CN') }}　·　仅师生可见</small
          >
          <p>{{ feedback.text || '老师已批阅。' }}</p>
        </div>
      </div>
      <div
        v-if="r.summary || r.plan"
        class="prose"
        v-html="md.render([r.summary, r.plan].join('\n\n'))"
      />
      <EntryRow
        v-for="e in r.entries"
        :key="e.id"
        :projects="db.projects"
        :entry="e"
        @click="edit(e, e.day, true)"
      />
    </details>
  </section>
</template>
