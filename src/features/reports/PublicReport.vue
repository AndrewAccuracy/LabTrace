<!-- 公开周报只读弹窗。使用广场过滤后的报告，绝不从原始发布版本回填正文。 -->
<script setup lang="ts">
import { people, weekNo } from '../../domain'
import { md } from '../../shared/ui'
import { useReading } from '../../stores/reading'
import { storeToRefs } from 'pinia'

const { report } = storeToRefs(useReading())
</script>
<template>
  <template v-if="report">
    <h3>{{ people[report.author][0] }} · 第 {{ weekNo(report.monday) }} 周</h3>
    <div v-for="e in report.entries" class="readme">
      <small>{{ e.day }}</small>
      <h3>{{ e.title }}</h3>
      <div class="prose" v-html="md.render(e.body)" />
    </div>
    <div class="prose" v-if="report.summary">
      <h3>本周总结</h3>
      <div v-html="md.render(report.summary)" />
    </div>
    <div class="prose" v-if="report.plan">
      <h3>下周计划</h3>
      <div v-html="md.render(report.plan)" />
    </div>
  </template>
</template>
