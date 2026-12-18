<!-- 只有创建者能补发邀请，受邀者确认加入后才能关联项目。 -->
<script setup lang="ts">
import { ref, computed } from 'vue'
import { self, accounts } from '../../stores/session'
import { useWorkspace } from '../../stores/workspace'
const props = defineProps<{ id: number }>()
const workspace = useWorkspace()
const project = computed(() => workspace.db.projects[props.id])
const selected = ref(-1)
async function invite() {
  if (await workspace.commit('invite', { id: props.id, invite: [selected.value] })) selected.value = -1
}
</script>
<template>
  <div v-if="project.owner === self" class="ai-fields">
    <select v-model="selected" aria-label="邀请项目成员">
      <option :value="-1">选择邀请成员</option>
      <option
        v-for="a in accounts.filter(
          (a) =>
            a.role !== 'admin' && !project.people.includes(a.id) && !project.pending?.includes(a.id),
        )"
        :key="a.id"
        :value="a.id"
      >
        {{ a.name }}
      </option>
    </select>
    <button class="outline" :disabled="selected === -1" @click="invite">发送邀请</button>
    <small v-if="project.pending?.length"
      >等待回应　{{ project.pending.map((i) => accounts[i].name).join('、') }}</small
    >
  </div>
  <div class="ai-fields" v-if="project.pending?.includes(self)">
    <span>{{ accounts[project.owner!].name }} 邀请你加入项目</span>
    <button class="primary" @click="workspace.commit('respond', { id, accept: true })">接受邀请</button>
    <button class="outline" @click="workspace.commit('respond', { id, accept: false })">拒绝</button>
  </div>
</template>
