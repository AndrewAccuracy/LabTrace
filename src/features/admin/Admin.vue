<!-- 管理页入口。通过 v-model 接收工作区配置，切换页签时保留未保存的试算与筛选条件。 -->
<script setup lang="ts">
import { ref } from 'vue'
import { UsersRound, Sparkles, SlidersHorizontal } from 'lucide-vue-next'
import { iso, type State } from '../../domain'
import DeskHeader from '../../shared/DeskHeader.vue'
import MembersPanel from './MembersPanel.vue'
import UsagePanel from './UsagePanel.vue'
import ModelPanel from './ModelPanel.vue'

const settings = defineModel<State['admin']>({ required: true })
const today = iso(new Date())
const tabs = ['成员与邀请', 'AI 用量', '模型配置']
const tab = ref(tabs[0])
const count = (role: string) => settings.value.roles.filter((r) => r === role).length
</script>
<template>
  <div class="desk admin">
    <DeskHeader>
      <span
        ><b>{{ count('学生') }}</b> 在读学生</span
      ><span
        ><b>{{ count('老师') }}</b> 指导老师</span
      ><span
        ><b>{{ count('已毕业') }}</b> 已毕业</span
      >
    </DeskHeader>
    <div class="desk-bar">
      <div class="section-nav">
        <button
          v-for="(label, i) in tabs"
          :key="label"
          :aria-pressed="tab === label"
          @click="tab = label"
        >
          <component :is="[UsersRound, Sparkles, SlidersHorizontal][i]" :size="16" />{{ label }}
        </button>
      </div>
      <small class="edition"
        >{{ today.slice(0, 4) }} 年 {{ Number(today.slice(5, 7)) }} 月　·　演示数据</small
      >
    </div>
    <KeepAlive>
      <MembersPanel v-if="tab === tabs[0]" v-model="settings" @usage="tab = tabs[1]" />
      <UsagePanel v-else-if="tab === tabs[1]" v-model="settings" @configure="tab = tabs[2]" />
      <ModelPanel v-else v-model="settings" />
    </KeepAlive>
  </div>
</template>
