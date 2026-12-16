<!-- 搜索和访客日期弹窗。只在当前视角的可见记录中匹配关键词。 -->
<script setup lang="ts">
import { computed, ref } from 'vue'
import { people } from '../../domain'
import EntryRow from '../../shared/EntryRow.vue'
import { useWorkspace } from '../../stores/workspace'
import { useShell } from '../../stores/shell'
import { useReading } from '../../stores/reading'
import { useEditor } from '../../stores/editor'
import { storeToRefs } from 'pinia'

const { db } = storeToRefs(useWorkspace())
const { modal } = storeToRefs(useShell())
const { all, archive, calendarDate } = storeToRefs(useReading())
const { edit } = useEditor()
const query = ref('')
const results = computed(() =>
  all.value.filter((e) =>
    [
      e.title,
      e.body,
      ...e.tags,
      ...e.projects.map((i) => db.value.projects[i].name),
      people[e.author][0],
    ]
      .join(' ')
      .toLowerCase()
      .includes(query.value.trim().toLowerCase()),
  ),
)
</script>
<template>
  <input
    v-if="modal === '搜索'"
    autofocus
    type="search"
    v-model="query"
    placeholder="搜索标题、正文、项目、标签或姓名"
  />
  <div v-else>{{ calendarDate }}</div>
  <EntryRow
    v-for="e in modal === '搜索' ? results : archive.filter((e) => e.day === calendarDate)"
    :key="e.id"
    :entry="e"
    :projects="db.projects"
    long
    @click="edit(e, e.day, modal === '当日记录')"
  />
  <small v-if="modal === '搜索' ? !results.length : !archive.some((e) => e.day === calendarDate)"
    >没有匹配的记录</small
  >
</template>
