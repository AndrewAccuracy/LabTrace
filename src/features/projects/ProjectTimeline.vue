<!-- 项目时间线。接收已按读者过滤的 entries，按项目、成员、日期和标签筛选。 -->
<script setup lang="ts">
import { online } from '../../stores/session'
import Participation from './Participation.vue'
import { computed, ref, watch } from 'vue'
import { ChevronRight, Star, UsersRound, GitBranch } from 'lucide-vue-next'
import { people, type Entry, type Project, type Viewer } from '../../domain'
import { color, icon, views } from '../../shared/ui'
import Avatar from '../../shared/Avatar.vue'
import EntryRow from '../../shared/EntryRow.vue'
const props = defineProps<{ id: number; projects: Project[]; entries: Entry[] }>()
const emit = defineEmits<{ back: []; read: [entry: Entry] }>()
const viewer = defineModel<Viewer>({ required: true })
const project = computed(() => props.projects[props.id])
const user = ref(-1),
  month = ref(''),
  tag = ref(''),
  stars = ref(false)
const rows = computed(() => props.entries.filter((e) => e.projects.includes(props.id)))
const tags = computed(() => [...new Set(rows.value.flatMap((e) => e.tags))])
const months = computed(() => [...new Set(rows.value.map((e) => e.day.slice(0, 7)))])
const filtered = computed(() =>
  rows.value.filter(
    (e) =>
      (user.value === -1 || e.author === user.value) &&
      e.day.startsWith(month.value) &&
      (!tag.value || e.tags.includes(tag.value)) &&
      (!stars.value || e.star),
  ),
)
const groups = computed(() =>
  [...new Set(filtered.value.map((e) => e.day.slice(0, 7)))].map((label) => ({
    label,
    entries: filtered.value.filter((e) => e.day.startsWith(label)),
  })),
)
function reset() {
  user.value = -1
  month.value = ''
  tag.value = ''
  stars.value = false
}
watch(viewer, reset)
</script>
<template>
  <section class="card">
    <div class="between wrapline">
      <button class="link" @click="emit('back')">全部项目 <ChevronRight /></button>
      <div v-if="!online" class="tabs">
        <button v-for="(v, k) in views" :class="{ picked: viewer === k }" @click="viewer = k">
          {{ v }}
        </button>
      </div>
    </div>
    <div class="intro">
      <span class="tile" :style="{ '--accent': color(id) }"><component :is="icon(id)" /></span>
      <div>
        <h2>{{ project.name }}</h2>
        <p>{{ project.description }}</p>
      </div>
    </div>
    <Participation v-if="online" :id="id" />
    <div class="members flex wrapline">
      <button :class="{ picked: user === -1 }" @click="user = -1"><UsersRound />全部成员</button>
      <button
        v-for="i in project.people"
        :key="i"
        :class="{ picked: user === i }"
        @click="user = user === i ? -1 : i"
      >
        <Avatar :id="i" />{{ people[i][0] }}
      </button>
    </div>
    <small
      >当前为{{ views[viewer] }}视角。{{
        viewer === 'self'
          ? '包含自己的草稿和成员已发布的公开记录。'
          : '仅显示该读者可以阅读的已发布内容。'
      }}</small
    >
  </section>
  <section class="card">
    <div class="between wrapline">
      <h2><GitBranch class="brand" />项目进展</h2>
      <div class="flex wrapline">
        <select aria-label="按月份查看" v-model="month">
          <option value="">全部月份</option>
          <option v-for="m in months" :value="m">{{ m }}</option>
        </select>
        <select aria-label="按标签查看" v-model="tag">
          <option value="">全部标签</option>
          <option v-for="t in tags" :value="t">{{ t }}</option>
        </select>
        <button class="outline" :class="{ gold: stars }" @click="stars = !stars" :aria-pressed="stars">
          <Star />里程碑
        </button>
      </div>
    </div>
    <div v-if="!groups.length" class="empty">
      暂无符合条件的记录 <button class="link" @click="reset">重置筛选</button>
    </div>
    <div v-for="group in groups" :key="group.label" class="period">
      <h3>{{ group.label.slice(0, 4) }} 年 {{ Number(group.label.slice(-2)) }} 月</h3>
      <EntryRow
        v-for="e in group.entries"
        :key="e.id"
        :entry="e"
        :projects="projects"
        long
        @click="emit('read', e)"
      />
    </div>
  </section>
</template>
<style scoped>
.intro {
  display: flex;
  align-items: center;
  gap: 16px;
  margin: 22px 0;
}
.intro h2 {
  font-size: 21px;
  word-break: break-word;
}
.intro .tile {
  width: 54px;
  height: 54px;
}
.intro .tile svg {
  height: 29px;
  width: 29px;
}
.intro p {
  color: var(--text);
  margin-top: 5px;
  overflow-wrap: anywhere;
}
.members {
  margin: 10px 0 16px;
  gap: 6px;
}
.members button {
  border-radius: 18px;
  border: 1px solid var(--edge);
  font-size: 13px;
  min-height: 34px;
  padding: 4px 12px 4px 7px;
  gap: 5px;
}
.members .picked {
  color: var(--brand);
  background: var(--soft);
  border-color: transparent;
}
.members .avatar {
  width: 23px;
  height: 23px;
}
.period {
  border-left: 1px solid var(--edge);
  padding-left: 22px;
  margin-left: 5px;
}
.period h3 {
  position: relative;
  margin: 24px 0 4px;
  color: var(--text);
}
.period h3:before {
  content: '';
  display: block;
  border-radius: 50%;
  width: 9px;
  height: 9px;
  background: var(--brand);
  box-shadow: 0 0 0 4px var(--soft);
  position: absolute;
  left: -27px;
}
select,
.outline {
  font-size: 13px;
  max-width: 150px;
  padding: 6px 10px;
}
@media (max-width: 580px) {
  .period {
    padding-left: 12px;
  }
  .period h3:before {
    left: -17px;
  }
  .intro .tile {
    width: 40px;
    height: 40px;
  }
  .intro h2 {
    font-size: 17px;
  }
  .intro {
    align-items: flex-start;
  }
  .flex {
    gap: 5px;
  }
  select,
  .outline {
    padding: 6px;
    font-size: 12px;
  }
}
</style>
