<!-- 实验室成员列表。按名册 ID 打开相应成员的可见档案。 -->
<script setup lang="ts">
import { ChevronRight } from 'lucide-vue-next'
import { people } from '../../domain'
import Avatar from '../../shared/Avatar.vue'
import { useWorkspace } from '../../stores/workspace'
import { useShell } from '../../stores/shell'

const { roleInfo } = useWorkspace()
const { profile } = useShell()
</script>
<template>
  <section class="card">
    <button class="row" v-for="(p, i) in people" :key="i" @click="profile(i)">
      <Avatar :id="i" /><span class="fill"
        ><strong>{{ p[0] }}</strong
        ><small>{{ roleInfo(i) }}</small></span
      ><ChevronRight />
    </button>
  </section>
</template>
