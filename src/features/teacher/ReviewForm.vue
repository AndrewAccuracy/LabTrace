<!-- 导师反馈表单。父组件按发布版本设置 key，草稿与正式反馈使用相同的版本标识、分开保存。 -->
<script setup lang="ts">
import { online } from '../../stores/session'
import { useWorkspace } from '../../stores/workspace'
import { ref, computed } from 'vue'
import { MessageSquareText, Send, CheckCheck } from 'lucide-vue-next'
import { iso, reviewKey, type State, type Report } from '../../domain'

const props = defineProps<{ db: State; teacher: number; report: Report }>()
const emit = defineEmits<{ finished: [text: string] }>()
const editing = ref(false)
const reviewId = computed(() => reviewKey(props.teacher, props.report))
const done = computed(() => props.db.reviews[reviewId.value])
const draft = computed({
  get: () => props.db.reviewDrafts[reviewId.value] ?? done.value?.text ?? '',
  set: (text: string) => {
    props.db.reviewDrafts[reviewId.value] = text
  },
})

async function finish() {
  const text = draft.value.trim()
  if (online) {
    if (!(await useWorkspace().commit('review', { key: reviewId.value, text }))) return
  } else
    props.db.reviews[reviewId.value] = { teacher: props.teacher, text, at: new Date().toISOString() }
  cancel()
  emit('finished', text)
}
function cancel() {
  delete props.db.reviewDrafts[reviewId.value]
  editing.value = false
}
</script>
<template>
  <div class="review-form">
    <div class="between">
      <h3><MessageSquareText :size="18" />导师反馈</h3>
      <small>仅师生可见</small>
    </div>
    <template v-if="!done || editing || db.reviewDrafts[reviewId] != null">
      <textarea
        aria-label="导师反馈"
        v-model="draft"
        rows="3"
        placeholder="写下建议、想追问的问题，或下次组会要讨论的内容…"
      />
      <div class="between wrapline">
        <small>{{
          db.reviewDrafts[reviewId] != null
            ? '草稿暂存在当前页面'
            : online
              ? '保存后学生可见'
              : '仅在本机模拟批阅'
        }}</small>
        <div class="flex">
          <button v-if="done" class="link" @click="cancel">取消修改</button>
          <button class="primary" @click="finish" :disabled="!!done?.text && !draft.trim()">
            <template v-if="draft.trim()"><Send :size="15" />保存反馈</template
            ><template v-else><CheckCheck :size="16" />标记已批阅</template>
          </button>
        </div>
      </div>
    </template>
    <template v-else>
      <p>{{ done.text || '已批阅，未留文字反馈。' }}</p>
      <div class="between">
        <small>{{ iso(new Date(done.at)) }} · {{ online ? '已回传' : '本地批阅' }}</small
        ><button class="link" @click="editing = true">
          {{ done.text ? '修改反馈' : '补充反馈' }}
        </button>
      </div>
    </template>
  </div>
</template>
