<!-- 成长档案。本人可编辑介绍，访客通过已过滤的记录查看日历与时间线。 -->
<script setup lang="ts">
import { self, online, role, accounts } from '../../stores/session'

import { ref } from 'vue'
import { PenLine, Settings2, Star } from 'lucide-vue-next'
import { people } from '../../domain'
import { md } from '../../shared/ui'
import Avatar from '../../shared/Avatar.vue'
import Calendar from '../../shared/Calendar.vue'
import EntryRow from '../../shared/EntryRow.vue'
import { useWorkspace } from '../../stores/workspace'
import { useShell } from '../../stores/shell'
import { useReading } from '../../stores/reading'
import { useEditor } from '../../stores/editor'
import { storeToRefs } from 'pinia'

const { db } = storeToRefs(useWorkspace())
const { roleInfo, today } = useWorkspace()
const { member, viewer } = storeToRefs(useShell())
const { show, toDay } = useShell()
const { archive } = storeToRefs(useReading())
const { openDate } = useReading()
const { edit } = useEditor()
const milestones = ref(false)
</script>
<template>
  <section class="card">
    <div class="between wrapline">
      <div class="flex">
        <Avatar :id="member" />
        <div>
          <h2>{{ people[member][0] }}</h2>
          <small>{{ roleInfo(member) }}</small>
        </div>
      </div>
    </div>
    <div v-if="member === self" class="readme">
      <div class="between">
        <small>README.md</small
        ><button class="link" v-if="viewer === 'self'" @click="show('编辑 README')">
          <PenLine />编辑
        </button>
      </div>
      <div class="prose" v-html="md.render(db.readme)" />
    </div>
    <div
      v-if="
        member === self ||
        (online &&
          role === 'teacher' &&
          accounts[member].mentor === self &&
          accounts[member].mode !== '隐藏')
      "
      class="archcal"
    >
      <div class="between">
        <h3>记录日历</h3>
        <small v-if="member !== self">仅统计可读的已发布记录</small>
        <button class="link" v-if="viewer === 'self'" @click="show('个人设置')">
          <Settings2 />{{ db.mode }}
        </button>
      </div>
      <Calendar
        :mode="member !== self ? accounts[member].mode : db.mode === '隐藏' ? '单色' : db.mode"
        :rows="archive"
        :today="today"
        @pick="(s) => (viewer === 'self' ? toDay(s) : openDate(s))"
      />
    </div>
  </section>
  <section class="card">
    <div class="between">
      <h2>成长时间线</h2>
      <button class="outline" :class="{ brand: milestones }" @click="milestones = !milestones">
        <Star />{{ milestones ? '显示全部' : '只看里程碑' }}
      </button>
    </div>
    <EntryRow
      v-for="e in archive.filter((e) => !milestones || e.star)"
      :key="e.id"
      :entry="e"
      :projects="db.projects"
      long
      @click="edit(e)"
    />
    <div class="empty" v-if="!archive.some((e) => !milestones || e.star)">暂无可见记录</div>
  </section>
</template>
