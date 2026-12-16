<!-- 个人介绍编辑框。打开时复制已有 Markdown，明确保存后更新个人档案。 -->
<script setup lang="ts">
import { ref } from 'vue'
import { useWorkspace } from '../../stores/workspace'
import { useShell } from '../../stores/shell'
import { storeToRefs } from 'pinia'

const { db } = storeToRefs(useWorkspace())
const { close } = useShell()
const readme = ref(db.value.readme)
function saveReadme() {
  db.value.readme = readme.value
  close()
}
</script>
<template>
  <textarea v-model="readme" rows="10" aria-label="个人介绍" />
  <button class="primary" @click="saveReadme">保存 README</button>
</template>
