<!-- 知识图谱。搜索、缩放和拖动浏览关系，点选节点后可阅读相邻记录。 -->
<script setup lang="ts">
import { ref, computed } from 'vue'
import { useReading } from '../../stores/reading'
import { useWorkspace } from '../../stores/workspace'
import { useEditor } from '../../stores/editor'
import { self } from '../../stores/session'
import { network, type Point } from './graph'
import { people } from '../../domain'
const reading = useReading(),
  workspace = useWorkspace(),
  editor = useEditor()
const query = ref(''),
  mine = ref(true),
  picked = ref(''),
  zoom = ref(1),
  x = ref(0),
  y = ref(0)
const rows = computed(() =>
  reading.all.filter(
    (e) =>
      (!mine.value || e.author === self) &&
      [e.title, e.body, ...e.tags, ...e.projects.map((i) => workspace.db.projects[i].name)]
        .join(' ')
        .toLowerCase()
        .includes(query.value.trim().toLowerCase()),
  ),
)
const graph = computed(() => network(rows.value.slice(0, 80), workspace.db.projects))
const selected = computed(() => graph.value.points.find((n) => n.id === picked.value))
const related = computed(
  () =>
    new Set(
      graph.value.links.flatMap(({ a, b }) =>
        a === selected.value ? [b] : b === selected.value ? [a] : [],
      ),
    ),
)
const list = computed(() =>
  graph.value.points.filter((n) => (!selected.value ? n.kind === '记录' : related.value.has(n))),
)
const paint = (n: Point) =>
  n.kind === '标签'
    ? 'var(--project-ochre)'
    : n.kind === '项目'
      ? 'var(--project-clay)'
      : 'var(--project-pine)'
function reset() {
  zoom.value = 1
  x.value = y.value = 0
  picked.value = ''
}
function scale(d: number) {
  zoom.value = Math.min(3, Math.max(0.65, zoom.value + d))
}
let prev: number[] = []
function down(e: PointerEvent) {
  const el = e.currentTarget as SVGSVGElement
  el.setPointerCapture(e.pointerId)
  prev = [e.clientX, e.clientY]
}
function move(e: PointerEvent) {
  const el = e.currentTarget as SVGSVGElement
  if (!el.hasPointerCapture(e.pointerId)) return
  x.value += ((e.clientX - prev[0]) * 760) / el.clientWidth
  y.value += ((e.clientY - prev[1]) * 760) / el.clientWidth
  prev = [e.clientX, e.clientY]
}
</script>
<template>
  <div class="card graph-card">
    <div class="between wrapline">
      <input
        v-model="query"
        placeholder="搜索记录、项目、标签"
        type="search"
        class="desk-search"
        @input="reset"
      />
      <label><input type="checkbox" v-model="mine" @change="reset" /> 仅我的记录</label>
      <div class="flex">
        <button class="outline" @click="scale(-0.2)">−</button
        ><button class="link" @click="reset">重置</button
        ><button class="outline" @click="scale(0.2)">＋</button>
      </div>
    </div>
    <div class="network">
      <div v-if="!rows.length" class="empty">
        暂无匹配记录。保存手记时添加标签、关联项目或写下 [[记录标题]] 即可建立连接。
      </div>
      <svg
        v-else
        viewBox="0 0 760 480"
        @pointerdown="down"
        @pointermove="move"
        @wheel.prevent="scale($event.deltaY < 0 ? 0.12 : -0.12)"
      >
        <g
          :transform="
            'translate(' + (380 + x) + ' ' + (240 + y) + ') scale(' + zoom + ') translate(-380 -240)'
          "
        >
          <line
            v-for="({ a, b }, idx) in graph.links"
            :key="idx"
            :x1="a.x"
            :x2="b.x"
            :y1="a.y"
            :y2="b.y"
            stroke="var(--project-pine)"
            :opacity="selected === a || selected === b ? 0.9 : 0.43"
          />
          <g
            v-for="n in graph.points"
            :key="n.id"
            :transform="'translate(' + n.x + ' ' + n.y + ')'"
            tabindex="0"
            role="button"
            :aria-label="n.title"
            @pointerdown.stop
            @click="picked = n.id"
            @keydown.enter="picked = n.id"
            :opacity="!selected || selected === n || related.has(n) ? 1 : 0.22"
          >
            <title>{{ n.title }}</title>
            <circle :r="selected === n ? 12 : n.entry ? 5 : 9" :fill="paint(n)" />
            <text
              v-if="!n.entry || selected === n || related.has(n) || rows.length < 20 || zoom > 1.7"
              text-anchor="middle"
              y="24"
              font-size="12"
              fill="var(--ink)"
            >
              {{ n.title.slice(0, 11) }}
            </text>
          </g>
        </g>
      </svg>
      <section>
        <small>松绿 · 记录　赭红 · 项目　金色 · 标签</small>
        <h3>{{ selected?.title || '记录索引' }}</h3>
        <button class="primary" v-if="selected?.entry" @click="editor.edit(selected.entry)">
          打开原文
        </button>
        <p v-if="selected">关联节点 · {{ list.length }}</p>
        <button class="row" v-for="n in list" :key="n.id" @click="picked = n.id">
          <span
            ><strong>{{ n.title }}</strong
            ><small>{{
              n.entry ? people[n.entry.author][0] + ' · ' + n.entry.day : n.kind
            }}</small></span
          >
        </button>
      </section>
    </div>
    <small
      >显示最近 {{ Math.min(rows.length, 80) }} / {{ rows.length }} 条匹配记录。用 [[记录标题]]
      连接手记，点击节点查看关联。</small
    >
  </div>
</template>
