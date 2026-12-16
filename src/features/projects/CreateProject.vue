<!-- 项目创建表单。确认后自动加入本人并跳转到新项目的时间线。 -->
<script setup lang="ts">
import { ref } from 'vue'
import { people } from '../../domain'
import { useWorkspace } from '../../stores/workspace'
import { useShell } from '../../stores/shell'
import { storeToRefs } from 'pinia'

const { db } = storeToRefs(useWorkspace())
const { toProject } = useShell()
const pname = ref(''),
  description = ref(''),
  participants = ref<number[]>([])
function create() {
  if (!pname.value.trim()) return
  db.value.projects.push({
    name: pname.value.trim(),
    people: [0, ...participants.value],
    description: description.value,
  })
  toProject(db.value.projects.length - 1)
}
</script>
<template>
  <form @submit.prevent="create">
    <label>项目名称<input autofocus required maxlength="40" v-model="pname" /></label>
    <label>研究方向或目标<textarea rows="3" v-model="description" /></label>
    <h3>项目成员</h3>
    <div class="flex wrapline">
      <span>Andrew（本人）</span
      ><label v-for="(p, i) in people.slice(1)" class="flex"
        ><input type="checkbox" v-model="participants" :value="i + 1" />{{ p[0] }}</label
      >
    </div>
    <small>项目关联不会自动公开成员的记录。</small>
    <button class="primary" :disabled="!pname.trim()">创建项目</button>
  </form>
</template>
