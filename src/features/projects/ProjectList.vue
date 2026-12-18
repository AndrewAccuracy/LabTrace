<!-- 项目列表。首页展示三个项目，项目空间显示全部，点击名称进入对应时间线。 -->
<script setup lang="ts">
import { self } from '../../stores/session'

import { FolderKanban, ChevronRight, Plus } from 'lucide-vue-next'
import { icon, color } from '../../shared/ui'
import Avatar from '../../shared/Avatar.vue'
import { useWorkspace } from '../../stores/workspace'
import { useShell } from '../../stores/shell'
import { storeToRefs } from 'pinia'

const { db } = storeToRefs(useWorkspace())
const { home } = storeToRefs(useShell())
const { show, go, toProject } = useShell()
</script>
<template>
  <section class="card">
    <div class="between">
      <h2><FolderKanban class="brand" />我的项目</h2>
      <button v-if="home" class="link" @click="go('项目空间')">全部项目 <ChevronRight /></button>
    </div>
    <button
      v-for="(p, i) in db.projects.slice(0, home ? 3 : undefined)"
      :key="i"
      class="row project"
      @click="toProject(i)"
    >
      <span class="tile" :style="{ '--accent': color(i) }"><component :is="icon(i)" /></span>
      <span class="fill"
        ><strong>{{ p.pending?.includes(self) ? '待接受邀请 · ' : '' }}{{ p.name }}</strong
        ><span class="avatars"
          ><Avatar v-for="n in p.people.slice(0, 4)" :key="n" :id="n" /><small
            >{{ p.people.length }} 人</small
          ></span
        ></span
      >
      <ChevronRight />
    </button>
    <button v-if="home" class="newproject" @click="show('新建项目')"><Plus />新建项目</button>
  </section>
</template>
