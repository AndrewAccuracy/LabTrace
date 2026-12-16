<!-- 按成员显示示例用量。点击调整额度通知上层切换到模型配置。 -->
<script setup lang="ts">
import { ArrowRight } from 'lucide-vue-next'
import { people, type State } from '../../domain'
import Avatar from '../../shared/Avatar.vue'
import { usage, total, units, used, cost } from './usage'

const settings = defineModel<State['admin']>({ required: true })
const emit = defineEmits<{ configure: [] }>()
</script>
<template>
  <section class="usage-band">
    <div>
      <small>已用 Token</small><strong>{{ units(used) }}</strong>
    </div>
    <div>
      <small>请求次数</small><strong>{{ units(total[2]) }}</strong>
    </div>
    <div>
      <small>预估费用</small><strong>¥ {{ cost(total[0], total[1], settings.ai) }}</strong>
    </div>
    <div>
      <small>实验室月额度</small><strong>{{ units(settings.ai.lab) }}</strong>
    </div>
  </section>
  <div class="between">
    <h2>成员用量</h2>
    <button class="link" @click="emit('configure')">调整额度 <ArrowRight /></button>
  </div>
  <div class="between usage-key">
    <small>每人每月 {{ units(settings.ai.individual) }} Token</small
    ><small><i /> 输入　<i /> 输出</small>
  </div>
  <div class="usage-line" v-for="([input, output, calls], i) in usage" :key="i">
    <div class="flex">
      <Avatar :id="i" /><strong>{{ people[i][0] }}</strong>
    </div>
    <div class="personal-usage">
      <div>
        <i
          :style="{ width: (100 * input) / Math.max(input + output, settings.ai.individual) + '%' }"
        /><i
          :style="{ width: (100 * output) / Math.max(input + output, settings.ai.individual) + '%' }"
        />
      </div>
      <small
        >输入 {{ units(input) }}　输出 {{ units(output) }}
        <b v-if="input + output >= settings.ai.individual">已达额度</b></small
      >
    </div>
    <small>{{ calls }} 次</small><strong>¥ {{ cost(input, output, settings.ai) }}</strong>
  </div>
</template>
