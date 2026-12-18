<!-- 项目创建表单。确认后自动加入本人并跳转到新项目的时间线。 -->
<script setup lang="ts">
import { self, online, accounts } from '../../stores/session'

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
async function create() {
  if (!pname.value.trim()) return
  if (online) {
    if (
      await useWorkspace().commit('project', {
        name: pname.value,
        description: description.value,
        invite: participants.value,
      })
    )
      toProject(db.value.projects.length - 1)
    return
  }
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
    <h3>{{ online ? '邀请成员' : '项目成员' }}</h3>
    <div class="flex wrapline">
      <span>{{ people[self][0] }}（本人）</span
      ><label v-for="(p, i) in people" v-show="i !== self && accounts[i]?.role !== 'admin'" class="flex"
        ><input type="checkbox" v-model="participants" :value="i" />{{ p[0] }}</label
      >
    </div>
    <small>{{ online ? '成员接受邀请后才能加入。' : '' }}项目关联不会自动公开成员的记录。</small>
    <button class="primary" :disabled="!pname.trim()">创建项目</button>
  </form>
</template>
