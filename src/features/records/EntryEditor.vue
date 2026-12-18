<!-- 写记录、编辑与只读预览。入口统一调用 useEditor().edit，未保存内容按草稿键暂存。 -->
<script setup lang="ts">
import { online, self } from '../../stores/session'

import { Star, Check } from 'lucide-vue-next'
import { people } from '../../domain'
import { access, md } from '../../shared/ui'
import { useWorkspace } from '../../stores/workspace'
import { useEditor } from '../../stores/editor'
import { storeToRefs } from 'pinia'

const { db } = storeToRefs(useWorkspace())
const { editing, readOnly, pending, draftKey, rendered, textTags } = storeToRefs(useEditor())
const { save, discard } = useEditor()
</script>
<template>
  <form v-if="editing" @submit.prevent="!readOnly && save()">
    <template v-if="!readOnly">
      <div class="between buffer">
        <small>{{
          online
            ? '保存前仅暂存在当前标签页'
            : pending[draftKey]
              ? '本地草稿 · 重新打开可继续编辑'
              : '修改会暂存在本机'
        }}</small
        ><button type="button" class="link" :disabled="!pending[draftKey]" @click="discard">
          丢弃草稿
        </button>
      </div>
      <input
        v-model="editing.title"
        class="editTitle"
        autofocus
        placeholder="记录标题"
        required
        maxlength="100"
      />
      <div class="flex wrapline">
        <input type="date" class="date" v-model="editing.day" required aria-label="记录日期" />
        <select v-model="editing.access" aria-label="发布后可见范围">
          <option v-for="(a, k) in access" :value="k">{{ a }}</option>
        </select>
        <button
          type="button"
          class="outline"
          :class="{ gold: editing.star }"
          @click="editing.star = !editing.star"
          :aria-pressed="editing.star"
        >
          <Star />里程碑
        </button>
      </div>
      <div class="between">
        <small>Markdown</small
        ><button class="link" type="button" @click="rendered = !rendered">
          {{ rendered ? '继续编辑' : '预览' }}
        </button>
      </div>
    </template>
    <template v-else
      ><small>{{ people[editing.author][0] }} · {{ editing.day }} · {{ access[editing.access] }}</small>
      <h2>{{ editing.title }}</h2></template
    >
    <textarea
      v-if="!rendered"
      v-model="editing.body"
      required
      rows="8"
      placeholder="今天有什么进展或新的想法？"
    />
    <div v-else class="prose" v-html="md.render(editing.body)" />
    <template v-if="!readOnly">
      <small>关联项目（可多选）</small>
      <div class="flex wrapline">
        <label
          v-for="(p, i) in db.projects"
          v-show="!online || p.people.includes(self)"
          class="option"
          :class="{ picked: editing.projects.includes(i) }"
        >
          <input type="checkbox" v-model="editing.projects" :value="i" />{{ p.name }}</label
        >
      </div>
      <input v-model="textTags" placeholder="标签，用空格分隔" />
      <small
        >用 [[记录标题]]
        关联知识图谱中的其他笔记。保存后仅本人看到改动，主动发布周报后才会分享。收窄可见范围会立即隐藏旧版中对应的内容。</small
      >
      <button class="primary" :disabled="!editing.title.trim() || !editing.body.trim()">
        <Check />保存记录
      </button>
    </template>
  </form>
</template>
