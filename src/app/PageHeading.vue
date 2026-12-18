<!-- 通用页面标题。根据页面和当前读者显示新建项目、写记录或导出入口。 -->
<script setup lang="ts">
import { self, online } from '../stores/session'

import { FolderPlus, Plus, Download } from 'lucide-vue-next'
import { useShell } from '../stores/shell'
import { useEditor } from '../stores/editor'
import { useWorkspace } from '../stores/workspace'
import { storeToRefs } from 'pinia'
import { downloadArchive } from '../features/archive/download'
const { page, journal, title, project, viewer, date, member } = storeToRefs(useShell())
const { show } = useShell()
const { edit } = useEditor()
const { db } = storeToRefs(useWorkspace())
const { today } = useWorkspace()
</script>
<template>
  <div class="between pagetitle">
    <h1 v-if="journal">
      <span>{{ page.slice(0, 2) }}</span
      >{{ page.slice(2) }}
    </h1>
    <h1 v-else>{{ project >= 0 ? '项目空间' : title }}</h1>
    <button v-if="page === '项目空间' && project < 0" class="primary" @click="show('新建项目')">
      <FolderPlus />新建项目
    </button>
    <button
      v-else-if="
        page === '我的记录' ||
        (project >= 0 && viewer === 'self' && (!online || db.projects[project].people.includes(self)))
      "
      class="primary"
      @click="edit(undefined, project >= 0 ? today : date)"
    >
      <Plus />写记录
    </button>
    <button
      v-if="page === '成长档案' && member === self && viewer === 'self'"
      class="outline"
      title="包括私密记录，请妥善保管"
      @click="downloadArchive"
    >
      <Download />导出记录
    </button>
  </div>
</template>
