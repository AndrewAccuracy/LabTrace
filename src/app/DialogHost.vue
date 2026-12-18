<!-- 全局弹窗容器。调用 useShell().show 打开内容，切换时重置滚动位置和输入焦点。 -->
<script setup lang="ts">
import { fault } from '../stores/session'

import { ref, watch } from 'vue'
import { X } from 'lucide-vue-next'
import Settings from './Settings.vue'
import EditReadme from '../features/archive/EditReadme.vue'
import RecordSearch from '../features/records/RecordSearch.vue'
import CreateProject from '../features/projects/CreateProject.vue'
import PublicReport from '../features/reports/PublicReport.vue'
import PublishPreview from '../features/reports/PublishPreview.vue'
import EntryEditor from '../features/records/EntryEditor.vue'
import { useShell } from '../stores/shell'
import { storeToRefs } from 'pinia'

const { modal, notice } = storeToRefs(useShell())
const { close } = useShell()
const dialog = ref<HTMLDialogElement>()
watch(
  modal,
  (name) => {
    const el = dialog.value
    if (!el) return
    if (!name) {
      el.close()
      return
    }
    if (!el.open) el.showModal()
    el.scrollTo(0, 0)
    el.querySelector<HTMLInputElement>('[autofocus]')?.focus()
  },
  { flush: 'post' },
)
</script>
<template>
  <dialog ref="dialog" @cancel="close" @click.self="close" aria-labelledby="caption">
    <div class="sheet">
      <div class="between dialog-heading">
        <h2 id="caption">{{ modal }}</h2>
        <button class="bare" aria-label="关闭" @click="close"><X /></button>
      </div>
      <p v-if="fault" role="alert">{{ fault }}</p>
      <Settings v-if="modal === '个人设置'" />
      <EditReadme v-else-if="modal === '编辑 README'" />
      <RecordSearch v-else-if="modal === '搜索' || modal === '当日记录'" />
      <CreateProject v-else-if="modal === '新建项目'" />
      <PublicReport v-else-if="modal === '实验室周报'" />
      <PublishPreview v-else-if="modal === '发布预览'" />
      <EntryEditor v-else-if="modal" />
    </div>
  </dialog>
  <div class="toast" role="status" v-if="notice">{{ notice }}</div>
</template>
