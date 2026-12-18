<!-- 应用根组件。装配导航、个人页面、教师和管理员工作区，管理浏览器事件生命周期。 -->
<script setup lang="ts">
import { online } from './stores/session'

import { onMounted, onUnmounted } from 'vue'
import Sidebar from './app/Sidebar.vue'
import TopBar from './app/TopBar.vue'
import DialogHost from './app/DialogHost.vue'
import PersonalPages from './app/PersonalPages.vue'
import Teacher from './features/teacher/Teacher.vue'
import Assistant from './features/ai/Assistant.vue'
import Admin from './features/admin/Admin.vue'
import { useWorkspace } from './stores/workspace'
import { useShell } from './stores/shell'
import { storeToRefs } from 'pinia'

const { db, warning } = storeToRefs(useWorkspace())
const { today } = useWorkspace()
const { page, dark, menu, journal, weeklyIssue, desk, modal } = storeToRefs(useShell())
const { notify, go, show, routeChanged } = useShell()
onMounted(() => window.addEventListener('hashchange', routeChanged))
onUnmounted(() => window.removeEventListener('hashchange', routeChanged))
function keyboard(e: KeyboardEvent) {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k' && !modal.value && !desk.value) {
    e.preventDefault()
    show('搜索')
  }
  if (e.key === 'Escape') menu.value = false
}
onMounted(() => window.addEventListener('keydown', keyboard))
onUnmounted(() => window.removeEventListener('keydown', keyboard))
</script>
<template>
  <div
    class="app"
    :class="{
      dark,
      menu,
      journal,
      weeklyIssue: weeklyIssue || page === '教师工作台' || page === '科研助手' || page === '知识图谱',
    }"
  >
    <Sidebar />
    <main>
      <TopBar />
      <div v-if="warning" class="warn">{{ warning }}</div>
      <div class="wrap">
        <Admin v-if="page === '实验室管理'" v-model="db.admin" />
        <Teacher
          v-else-if="page === '教师工作台'"
          :db="db"
          :today="today"
          @admin="go('实验室管理')"
          @notify="notify"
        />
        <Assistant v-else-if="page === '科研助手'" /><PersonalPages v-else />
        <footer v-if="!online">
          LabTrace　·　本地原型，档案保存在当前浏览器，模型调用按所选范围发送材料
        </footer>
      </div>
    </main>
    <DialogHost />
  </div>
</template>
