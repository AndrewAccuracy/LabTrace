<!-- 主导航。点击项目或功能入口切换页面，在手机上同步收起菜单。 -->
<script setup lang="ts">
import { role, online, self, accounts, logout } from '../stores/session'
import { people } from '../domain'
import { Network, PanelLeft, LogOut } from 'lucide-vue-next'
import {
  LayoutGrid,
  BookOpenText,
  Files,
  Sprout,
  Sparkles,
  FolderKanban,
  Newspaper,
  Users,
  Plus,
  GraduationCap,
  ShieldCheck,
  Settings2,
  ChevronsUpDown,
} from 'lucide-vue-next'
import { color } from '../shared/ui'
import Avatar from '../shared/Avatar.vue'
import { useWorkspace } from '../stores/workspace'
import { useShell } from '../stores/shell'
import { storeToRefs } from 'pinia'

const { db } = storeToRefs(useWorkspace())
const { page, project, menu } = storeToRefs(useShell())
const { go, show, toProject } = useShell()
const personal = [
  ['工作台', LayoutGrid],
  ['我的记录', BookOpenText],
  ['我的周报', Files],
  ['成长档案', Sprout],
  ['科研助手', Sparkles],
] as const
const lab = [
  ['项目空间', FolderKanban],
  ['知识图谱', Network],
  ['周报广场', Newspaper],
  ['实验室成员', Users],
] as const
const navigation = [
  ['个人空间', personal],
  ['实验室', lab],
] as const
</script>
<template>
  <div class="shade" @click="menu = false" />
  <aside>
    <div class="between">
      <button class="logo" @click="go('工作台')">
        <svg width="33" height="35" viewBox="0 0 34 36" fill="none" aria-hidden="true">
          <path d="M2 24L17 16L32 24L17 33Z" fill="var(--heat-2)" />
          <path d="M2 17L17 9L32 17L17 26Z" fill="var(--heat-3)" />
          <path d="M2 10L17 2L32 10L17 19Z" fill="var(--brand)" /></svg
        >LabTrace
      </button>
      <button class="bare" title="收起侧栏" @click="menu = !menu"><PanelLeft /></button>
    </div>
    <div class="navscroll">
      <template v-if="role !== 'admin'">
        <nav v-for="[label, items] in navigation" :key="label">
          <h4>{{ label }}</h4>
          <button
            v-for="[name, Icon] in items"
            :key="name"
            :class="{ active: page === name }"
            @click="go(name)"
          >
            <component :is="Icon" />{{ name }}
          </button>
        </nav>
        <nav>
          <h4>
            我的项目 <button title="新建项目" @click="show('新建项目')"><Plus :size="16" /></button>
          </h4>
          <button
            v-for="(p, i) in db.projects"
            v-show="!online || p.people.includes(self) || p.pending?.includes(self)"
            :key="i"
            :class="{ active: project === i }"
            @click="toProject(i)"
          >
            <i :style="{ background: color(i) }" /><span class="cut"
              >{{ p.pending?.includes(self) ? '邀请 · ' : '' }}{{ p.name }}</span
            >
          </button>
        </nav>
      </template>
    </div>
    <nav>
      <button
        v-if="!online || role === 'teacher'"
        @click="go('教师工作台')"
        :class="{ active: page === '教师工作台' }"
      >
        <GraduationCap />教师工作台
      </button>
      <button
        v-if="!online || role === 'admin'"
        @click="go('实验室管理')"
        :class="{ active: page === '实验室管理' }"
      >
        <ShieldCheck />实验室管理</button
      ><button v-if="online" @click="logout"><LogOut />退出登录</button
      ><button v-else @click="show('个人设置')"><Settings2 />个人设置</button>
    </nav>
    <button class="account" title="个人设置" @click="show('个人设置')">
      <Avatar :id="self" /><span class="fill cut"
        ><strong>{{ accounts[self]?.name || people[0][0] }}</strong
        ><small>{{ online ? people[self][1] : '硕士研究生' }}</small></span
      ><Settings2 v-if="online" :size="18" /><ChevronsUpDown v-else :size="16" />
    </button>
  </aside>
</template>
