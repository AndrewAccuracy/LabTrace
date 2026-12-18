<!-- 普通页面的布局与选择。保持首页双栏和项目、档案、周报各自的显示条件。 -->
<script setup lang="ts">
import Graph from '../features/archive/Graph.vue'
import JournalHeader from '../features/journal/JournalHeader.vue'
import ClassicHero from '../features/journal/ClassicHero.vue'
import PageHeading from './PageHeading.vue'
import RecordList from '../features/records/RecordList.vue'
import WeekSummary from '../features/reports/WeekSummary.vue'
import ReportHistory from '../features/reports/ReportHistory.vue'
import ReportFeed from '../features/reports/ReportFeed.vue'
import ProjectTimeline from '../features/projects/ProjectTimeline.vue'
import Members from '../features/archive/Members.vue'
import Profile from '../features/archive/Profile.vue'
import ProjectList from '../features/projects/ProjectList.vue'
import CalendarCard from '../features/archive/CalendarCard.vue'
import { useWorkspace } from '../stores/workspace'
import { useShell } from '../stores/shell'
import { useReading } from '../stores/reading'
import { useEditor } from '../stores/editor'
import { storeToRefs } from 'pinia'

const { db } = storeToRefs(useWorkspace())
const { issue, home, page, project, journal, viewer, member } = storeToRefs(useShell())
const { go } = useShell()
const { all } = storeToRefs(useReading())
const { edit } = useEditor()
</script>
<template>
  <JournalHeader v-if="issue" />
  <ClassicHero v-else-if="home" />
  <PageHeading v-else />
  <div :class="{ dashboard: home }">
    <div class="stack">
      <RecordList v-if="(home && !journal) || page === '我的记录' || page === '我的周报'" :key="page">
        <WeekSummary v-if="page === '我的周报'" />
      </RecordList>
      <ReportHistory v-if="page === '我的周报'" />
      <ReportFeed v-if="home || page === '周报广场'" />
      <ProjectTimeline
        v-if="project >= 0"
        :key="project"
        v-model="viewer"
        :id="project"
        :projects="db.projects"
        :entries="all"
        @read="edit($event)"
        @back="go('项目空间')"
      />

      <Graph v-if="page === '知识图谱'" /><Members v-if="page === '实验室成员'" />
      <Profile v-if="page === '成长档案'" :key="member" />
    </div>
    <div class="stack">
      <ProjectList v-if="(home && !journal) || (page === '项目空间' && project < 0)" />
      <CalendarCard v-if="home" />
    </div>
  </div>
</template>
