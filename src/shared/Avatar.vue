<!-- 成员头像。传入名册 id，颜色和形象由同一编号决定。 -->
<script setup lang="ts">
import { accounts } from '../stores/session'

import { people } from '../domain'
defineProps<{ id: number }>()
const back = ['#b9ccb2', '#e6bba1', '#cbd0a5', '#dfca96', '#ecc69a', '#cdbba7']
const shirt = ['#304c37', '#ae533b', '#65703e', '#845d33', '#a64b42', '#675040']
</script>
<template>
  <img v-if="accounts[id]?.avatar" class="avatar" :src="accounts[id].avatar" :alt="people[id][0]" /><svg
    v-else
    class="avatar"
    viewBox="0 0 48 48"
    :style="{ background: back[id % 6] }"
    role="img"
    :aria-label="people[id][0]"
  >
    <g fill="#373027">
      <path
        v-if="id === 1 || id === 4"
        d="M10 19 Q10 5 23 5T38 21Q38 29 43 34Q39 40 25 40T6 34Q10 28 10 19"
      />
      <circle v-if="id === 4" cx="30" cy="7" r="7" />
      <path d="M11 20Q8 7 22 6T37 21V27H11Z" />
    </g>
    <path :fill="shirt[id % 6]" d="M4 50Q6 36 20 35H28Q43 36 44 50" />
    <g fill="#f3d2ab">
      <path d="M20 29H28V37Q24 43 20 37Z" />
      <circle cx="12" cy="23" r="3" />
      <circle cx="36" cy="23" r="3" />
      <path d="M13 17Q25 16 28 11L35 18V25C34 37 15 39 13 25Z" />
    </g>
    <path
      v-if="id === 0 || id === 2"
      fill="#373027"
      d="M11 22L8 16L10 14L7 10L14 11L12 7L19 8L24 3Q43 7 36 22L30 13L20 19L21 16Z"
    />
    <g fill="none" stroke="#373027" stroke-linecap="round" stroke-width="1.2">
      <path d="M19 22v1m10-1v1m-7 5q2 2 4 0" />
      <g v-if="id === 0 || id === 3">
        <circle cx="18.5" cy="23" r="4.2" />
        <circle cx="29.5" cy="23" r="4.2" />
        <path d="M23 22h2" />
      </g>
    </g>
  </svg>
</template>
