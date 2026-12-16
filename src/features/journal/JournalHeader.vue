<!-- 连接期刊页头与工作区。由主页面在期刊模式下挂载，同步日期与项目导航。 -->
<script setup lang="ts">
import { start } from '../../domain'
import Journal from './Journal.vue'
import { useWorkspace } from '../../stores/workspace'
import { useShell } from '../../stores/shell'
import { useWeek } from '../../stores/week'
import { useEditor } from '../../stores/editor'
import { storeToRefs } from 'pinia'

const { db, own } = storeToRefs(useWorkspace())
const { today } = useWorkspace()
const { date, weeklyIssue } = storeToRefs(useShell())
const { go, toProject, show } = useShell()
const { weekRows, range, history } = storeToRefs(useWeek())
const { review } = useWeek()
const { edit } = useEditor()
</script>
<template>
  <Journal
    v-model="date"
    :weekly="weeklyIssue"
    :today="today"
    :entries="own"
    :projects="db.projects"
    :week-rows="weekRows"
    :range="range"
    :published="history.some((r) => r.monday === start(date))"
    @edit="edit($event)"
    @write="edit(undefined, date)"
    @project="toProject"
    @page="go"
    @create="show('新建项目')"
    @review="review"
  />
</template>
