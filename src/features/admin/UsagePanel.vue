<!-- 按成员显示本机或演示用量。点击调整额度通知上层切换到模型配置。 -->
<script setup lang="ts">
import { tasks } from '../ai/catalog'
import { ArrowRight } from 'lucide-vue-next'
import { people, type State } from '../../domain'
import Avatar from '../../shared/Avatar.vue'
import { units, useMeter } from './usage'

const settings = defineModel<State['admin']>({ required: true })
const { meter, used, ai } = useMeter(settings)
const emit = defineEmits<{ configure: [] }>()
</script>
<template>
  <section class="usage-band">
    <div>
      <small>已用 Token</small><strong>{{ units(used) }}</strong>
    </div>
    <div>
      <small>请求次数</small><strong>{{ units(meter.total[2]) }}</strong>
    </div>
    <div>
      <small>预估费用</small><strong>¥ {{ meter.price() }}</strong>
    </div>
    <div>
      <small>实验室月额度</small><strong>{{ units(meter.limits.lab) }}</strong>
    </div>
  </section>
  <div class="between">
    <h2>成员用量 · {{ ai.config ? '本机' : '演示' }}</h2>
    <button class="link" @click="emit('configure')">调整额度 <ArrowRight /></button>
  </div>
  <p v-if="ai.config">
    本地 {{ ai.usage.filter((u) => u.route === 'local').length }} 次　云端
    {{ ai.usage.filter((u) => u.route === 'cloud').length }} 次　其中估算用量
    {{ ai.usage.filter((u) => u.estimated).length }} 次　<small
      >仅计成功返回的结果，费用按调用时单价估算。</small
    >
  </p>
  <div class="between usage-key">
    <small>每人每月 {{ units(meter.limits.individual) }} Token</small
    ><small><i /> 输入　<i /> 输出</small>
  </div>
  <div class="usage-line" v-for="([input, output, calls], i) in meter.rows" :key="i">
    <div class="flex">
      <Avatar :id="i" /><strong>{{ people[i][0] }}</strong>
    </div>
    <div class="personal-usage">
      <div>
        <i
          :style="{ width: (100 * input) / Math.max(input + output, meter.limits.individual) + '%' }"
        /><i
          :style="{ width: (100 * output) / Math.max(input + output, meter.limits.individual) + '%' }"
        />
      </div>
      <small
        >输入 {{ units(input) }}　输出 {{ units(output) }}
        <b v-if="input + output >= meter.limits.individual">已达额度</b></small
      >
    </div>
    <small>{{ calls }} 次</small><strong>¥ {{ meter.price(i) }}</strong>
  </div>
  <details v-if="ai.config && ai.usage.length">
    <summary>最近 20 次调用</summary>
    <div v-for="(u, i) in ai.usage.slice(-20).reverse()" :key="i" class="between ai-fields">
      <strong>{{ people[u.actor][0] }} · {{ tasks[u.task][0] }}</strong>
      <span>{{ u.route === 'local' ? '本地' : '云端' }} · {{ u.model }}</span>
      <small
        >{{ u.estimated ? '估算' : '' }}输入 {{ units(u.input) }}　输出 {{ units(u.output) }}　¥
        {{ u.cost.toFixed(4) }}</small
      >
    </div>
  </details>
</template>
