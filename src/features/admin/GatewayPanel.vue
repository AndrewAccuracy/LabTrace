<!-- 本机服务配置。密钥仅存在于当前表单，切换页面或提交后清空。 -->
<script setup lang="ts">
import { online } from '../../stores/session'

import { ref, onDeactivated } from 'vue'
import { useAI, type Config } from '../../stores/ai'
const ai = useAI()
function form(config: Config) {
  return { ...config, local: { ...config.local, key: '' }, cloud: { ...config.cloud, key: '' } }
}
const draft = ref(form(ai.config!))
const code = ref(''),
  error = ref(''),
  saved = ref(false),
  busy = ref(false)
const endpoints = ['local', 'cloud'] as const
const prices = [
  ['lab', '实验室每月 Token'],
  ['individual', '每人每月 Token'],
  ['priceIn', '输入单价'],
  ['priceOut', '输出单价'],
] as const
function clear() {
  draft.value.local.key = draft.value.cloud.key = code.value = ''
}
onDeactivated(clear)
async function save() {
  if (busy.value) return
  busy.value = true
  error.value = ''
  saved.value = false
  try {
    await ai.saveConfig({ adminCode: code.value, config: draft.value })
    draft.value = form(ai.config!)
    saved.value = true
  } catch (e) {
    error.value = e instanceof Error ? e.message : '无法更新配置'
  } finally {
    clear()
    busy.value = false
  }
}
</script>
<template>
  <form @submit.prevent="save" @input="saved = false" autocomplete="off">
    <div class="between">
      <h2>混合接入</h2>
      <label class="flex"><input v-model="draft.enabled" type="checkbox" />允许模型调用</label>
    </div>
    <small
      >仅本次服务运行期间生效。地址填写兼容接口根路径（含 /v1），请勿在地址中放入凭据。接口需支持 Chat
      Completions。</small
    >
    <div class="fields ai-settings">
      <div v-for="id in endpoints" :key="id">
        <h3>{{ id === 'local' ? '本地模型 · 默认' : '云端 API · 可选' }}</h3>
        <label
          >服务地址<input
            type="url"
            :required="id === 'local'"
            v-model.trim="draft[id].base"
            :placeholder="id === 'local' ? 'http://127.0.0.1:11434/v1' : 'https://example.invalid/v1'"
        /></label>
        <label>模型名称<input :required="id === 'local'" v-model.trim="draft[id].model" /></label>
        <label
          >API Key<input
            type="password"
            autocomplete="new-password"
            v-model="draft[id].key"
            :placeholder="
              draft[id].hasKey ? '已配置，同地址留空保留' : id === 'local' ? '可选' : '启用云端时必填'
            "
        /></label>
      </div>
    </div>
    <small>清空云端地址与模型可移除本次云端配置。云端按次确认，受限材料只能在本机处理。</small>
    <h3>月度额度与云端价格（元 / 百万 Token）</h3>
    <div class="fields">
      <label v-for="([key, label], i) in prices" :key="key"
        >{{ label
        }}<input
          type="number"
          required
          :step="i < 2 ? 1 : 'any'"
          :min="i < 2 ? 1 : 0"
          v-model.number="draft[key]"
      /></label>
    </div>
    <label v-if="!online"
      >本机管理码<input
        type="password"
        autocomplete="new-password"
        required
        placeholder="见启动服务的终端"
        v-model="code"
    /></label>
    <button type="submit" class="primary" :disabled="busy">应用本次配置</button>
    <p v-if="error" role="alert">{{ error }}</p>
    <p v-if="saved" role="status">配置已应用。重启服务后将重新读取环境变量。</p>
  </form>
</template>
