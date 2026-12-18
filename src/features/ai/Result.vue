<!-- 结果只按纯文本展示，仅本次材料的有效编号可打开来源。 -->
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useShell } from '../../stores/shell'
import { useEditor } from '../../stores/editor'
import { singleEntry, type Task } from './catalog'
import type { Source } from './sources'
import type { Reply } from '../../stores/ai'
const props = defineProps<{ reply: Reply; sources: Source[]; task: Task }>()
defineEmits<{ adopt: [] }>()
const shell = useShell(),
  editor = useEditor()
const result = ref<HTMLElement>()
onMounted(() => result.value?.scrollIntoView({ block: 'nearest' }))
const parts = computed(() =>
  props.reply.text.split(/(\[\d+\])/).map((text) => ({
    text,
    source: /^\[\d+\]$/.test(text) ? props.sources[Number(text.slice(1, -1)) - 1] : undefined,
  })),
)
async function copy() {
  try {
    await navigator.clipboard.writeText(props.reply.text)
    shell.notify('已复制正文')
  } catch {
    shell.notify('请选中正文手动复制')
  }
}
function open(s: Source) {
  editor.edit(s.entry, s.entry.day, true)
}
</script>
<template>
  <section class="ai-result" ref="result" aria-live="polite">
    <div class="between">
      <h3>{{ reply.usage ? '生成草稿' : '离线摘录' }}</h3>
      <button class="link" @click="copy">复制正文</button>
    </div>
    <small v-if="reply.usage"
      >{{ reply.usage.model }} · {{ reply.usage.estimated ? '估算' : '' }}输入 {{ reply.usage.input }} /
      输出 {{ reply.usage.output }} Token</small
    >
    <div class="ai-text">
      <template v-for="(p, i) in parts" :key="i"
        ><button v-if="p.source" class="link" @click="open(p.source)">{{ p.text }}</button
        ><template v-else>{{ p.text }}</template></template
      >
    </div>
    <small>请核对原文后再使用。以下编号对应本次材料。</small>
    <div class="ai-refs">
      <button class="link" v-for="(s, i) in sources" :key="s.id" @click="open(s)">
        [{{ i + 1 }}] {{ s.data.author }} · {{ s.data.project || '个人记录' }} · {{ s.data.title }} ↗
      </button>
    </div>
    <button v-if="task === 'week' || singleEntry(task)" class="outline" @click="$emit('adopt')">
      {{ task === 'week' ? '追加到周总结草稿' : '打开编辑器核对' }}
    </button>
  </section>
</template>
