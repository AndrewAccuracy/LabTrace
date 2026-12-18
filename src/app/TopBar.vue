<!-- 面包屑、搜索与主题切换。工作区页面显示演示身份，隐藏个人搜索。 -->
<script setup lang="ts">
import { self, portal, online, role } from '../stores/session'

import { PanelLeft, ChevronRight, Search, Sun, Moon } from 'lucide-vue-next'
import Avatar from '../shared/Avatar.vue'
import { useShell } from '../stores/shell'
import { storeToRefs } from 'pinia'

const { page, project, menu, title, dark, desk } = storeToRefs(useShell())
const { profile, show } = useShell()
</script>
<template>
  <header>
    <button class="bare open-menu" title="切换侧栏" @click="menu = !menu"><PanelLeft /></button
    ><b class="divider" />
    <span class="crumb">{{
      project >= 0
        ? '项目空间'
        : desk || ['项目空间', '周报广场', '实验室成员'].includes(page)
          ? '实验室'
          : '个人空间'
    }}</span
    ><ChevronRight class="crumb" :size="15" /><span class="cut">{{ title }}</span>
    <div class="spacer" />
    <small v-if="online && desk" class="role-demo">{{ portal }}</small
    ><small v-else-if="page === '科研助手'" class="role-demo">单机工作区</small
    ><small v-else-if="desk" class="role-demo"
      ><span>{{ page === '教师工作台' ? '教师' : '管理员' }}视角 · </span>本地演示</small
    >
    <button v-else class="search" @click="show('搜索')">
      <Search :size="16" /><span>搜索记录</span><kbd>⌘ K</kbd>
    </button>
    <button class="bare" title="切换主题" @click="dark = !dark">
      <Sun v-if="dark" /><Moon v-else />
    </button>
    <b class="divider" /><button
      title="个人主页"
      @click="role === 'admin' ? show('个人设置') : profile(self)"
    >
      <Avatar :id="self" />
    </button>
  </header>
</template>
