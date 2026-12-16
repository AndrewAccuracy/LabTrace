<!-- 管理与教师页头。传入 teaching 选择主题，默认插槽放统计摘要。 -->
<script setup lang="ts">
import DeskArt from './DeskArt.vue'
defineProps<{ teaching?: boolean }>()
</script>
<template>
  <div class="desk-header">
    <div>
      <p class="kicker">{{ teaching ? 'MENTOR' : 'ADMIN' }}　 /　 LABTRACE</p>
      <h1 v-if="teaching"><span>教师</span>工作台</h1>
      <h1 v-else><span>实验室</span>管理</h1>
      <div class="desk-caption"><slot /></div>
    </div>
    <DeskArt :teaching="teaching" />
  </div>
</template>
