<!-- 单条记录摘要。传入 entry 和 projects，父组件决定点击后是否允许修改。 -->
<script setup lang="ts">
import { Star } from 'lucide-vue-next'
import { type Entry, type Project, people } from '../domain'
import { icon, color, locks, access } from './ui'
defineProps<{ entry: Entry; projects: Project[]; long?: boolean }>()
</script>
<template>
  <button class="row entry">
    <span class="tile" :style="{ '--accent': color(entry.projects[0] ?? 5) }"
      ><component :is="icon(entry.projects[0] ?? 5)"
    /></span>
    <span class="fill">
      <strong>{{ entry.title }} <Star v-if="entry.star" class="gold" :size="14" /></strong>
      <small
        ><template v-if="long">{{ people[entry.author][0] }} · </template
        >{{ entry.projects.map((i) => projects[i].name).join('、') || '个人记录'
        }}<template v-if="entry.tags.length">
          <span class="dotsep">·</span> {{ entry.tags.map((t) => '#' + t).join('　') }}</template
        ></small
      >
    </span>
    <small class="flex"
      ><component :is="locks[entry.access]" :size="14" :aria-label="access[entry.access]" />{{
        long ? entry.day : entry.time
      }}</small
    >
  </button>
</template>
