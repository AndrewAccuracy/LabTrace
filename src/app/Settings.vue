<!-- 个人设置。修改记录日历模式、版式和深浅主题。 -->
<script setup lang="ts">
import { online, role } from '../stores/session'
import AccountForm from './AccountForm.vue'
import { modes } from '../shared/ui'
import { useWorkspace } from '../stores/workspace'
import { useShell } from '../stores/shell'
import { storeToRefs } from 'pinia'
import fontLicense from '../fonts/OFL.txt?raw'
const { db } = storeToRefs(useWorkspace())
const { journal, dark } = storeToRefs(useShell())
</script>
<template>
  <AccountForm v-if="online" /><template v-if="role !== 'admin'"
    ><h3>记录日历</h3>
    <div class="tabs">
      <button v-for="m in modes" :class="{ picked: db.mode === m }" @click="db.mode = m">
        {{ m }}
      </button>
    </div>
    <p>
      {{
        db.mode === '隐藏'
          ? '仅自己能看见单色日历，其他人看不到日历。'
          : db.mode === '单色'
            ? '所有写过记录的日子使用同一种颜色。'
            : '根据每天的记录条数显示不同深浅。'
      }}
      指导教师只能看到已发布且有权查看的记录日历。
    </p>
  </template>
  <h3>外观</h3>
  <div class="tabs">
    <button :class="{ picked: journal }" :aria-pressed="journal" @click="journal = true">期刊版</button>
    <button :class="{ picked: !journal }" :aria-pressed="!journal" @click="journal = false">
      经典版
    </button>
  </div>
  <button class="outline" @click="dark = !dark">{{ dark ? '切换到浅色' : '切换到深色' }}</button>
  <p v-if="!online">LabTrace 本地设计原型。数据保存在这个浏览器中，请勿录入真实科研机密。</p>
  <details>
    <summary>Source Serif 4 · 字体许可</summary>
    <pre style="white-space: pre-wrap">{{ fontLicense }}</pre>
  </details>
</template>
