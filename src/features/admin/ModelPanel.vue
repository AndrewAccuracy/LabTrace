<!-- 模型和配额试算。编辑本地副本，保存时才回写配置，不发起网络请求。 -->
<script setup lang="ts">
import { ref, watch } from 'vue'
import { type State } from '../../domain'
import { total, units, cost } from './usage'

const settings = defineModel<State['admin']>({ required: true })
const saved = ref(false)
const config = ref({ ...settings.value.ai })
function save() {
  if (!config.value.model.trim()) return
  settings.value.ai = { ...config.value }
  saved.value = true
}
watch(config, () => (saved.value = false), { deep: true })
</script>
<template>
  <div class="admin-columns">
    <form @submit.prevent="save">
      <div class="between">
        <h2>AI 服务 · 演示</h2>
        <label class="flex"><input type="checkbox" v-model="config.enabled" />模拟启用</label>
      </div>
      <small>运行 npm run ai 并从本机服务打开，即可配置真实模型与额度。</small
      ><label>兼容接口地址<input disabled value="https://example.invalid/v1" /></label>
      <label>API Key<input disabled placeholder="本地演示不接收真实密钥" /></label>
      <label>模型名称<input required v-model.trim="config.model" /></label>
      <h2>配额与单价</h2>
      <div class="fields">
        <label
          >实验室每月 Token<input type="number" min="1" required v-model.number="config.lab"
        /></label>
        <label
          >每人每月 Token<input type="number" min="1" required v-model.number="config.individual"
        /></label>
        <label
          >输入（元 / 百万 Token）<input
            type="number"
            min="0"
            step="any"
            required
            v-model.number="config.priceIn"
        /></label>
        <label
          >输出（元 / 百万 Token）<input
            type="number"
            min="0"
            step="any"
            required
            v-model.number="config.priceOut"
        /></label>
      </div>
      <button class="primary" :disabled="!config.model.trim()">
        {{ saved ? '已保存到本地' : '保存演示配置' }}
      </button>
    </form>
    <section class="paper-inset">
      <h2>费用试算</h2>
      <p>按本月示例用量计算</p>
      <strong class="cost-preview">¥ {{ cost(total[0], total[1], config) }}</strong>
      <p>输入 {{ units(total[0]) }} Token<br />输出 {{ units(total[1]) }} Token</p>
      <hr />
      <small>模型和价格仅用于本地演示。保存后用量页会同步更新，不会发起 API 请求。</small>
    </section>
  </div>
</template>
