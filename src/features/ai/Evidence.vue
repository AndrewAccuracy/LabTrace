<!-- 展示实际进入提示词的节选与被跳过的条目，原文以只读方式打开。 -->
<script setup lang="ts">
import { computed } from 'vue'
import { useEditor } from '../../stores/editor'
import type { Source } from './sources'
const props = defineProps<{ matches: Source[]; sources: Source[]; single: boolean }>()
const omitted = defineModel<string[]>('omitted', { required: true })
const editor = useEditor()
const indexed = computed(
  () => new Map(props.sources.map((s, i) => [s.id, { index: i + 1, body: s.data.body }])),
)
const labels = { private: '仅自己', mentor: '师生可见', lab: '实验室可见' }
</script>
<template>
  <details class="ai-evidence">
    <summary>
      核对材料　{{ sources.length }} / {{ matches.length }} 条　<small>展开查看内容与范围</small>
    </summary>
    <div v-for="s in matches" :key="s.id" class="ai-source">
      <div class="ai-fields">
        <label v-if="!single"
          ><input
            type="checkbox"
            :checked="!omitted.includes(s.id)"
            @change="
              omitted = omitted.includes(s.id) ? omitted.filter((id) => id !== s.id) : [...omitted, s.id]
            "
          />
          纳入</label
        >
        <button class="link" @click="editor.edit(s.entry, s.entry.day, true)">
          {{ indexed.has(s.id) ? '[' + indexed.get(s.id)?.index + ']' : '未选用' }} {{ s.data.title }} ↗
        </button>
      </div>
      <small
        >{{ s.data.date }} · {{ s.data.author }} · {{ s.data.project || '无项目' }} ·
        {{ labels[s.data.access] }}</small
      >
      <div v-if="indexed.has(s.id)" class="ai-text">{{ indexed.get(s.id)?.body }}</div>
    </div>
  </details>
</template>
