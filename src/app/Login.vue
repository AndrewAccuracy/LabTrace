<!-- 三个入口共享登录表单。服务端决定角色，前端不提供切换身份的下拉框。 -->
<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { enter, portal, role } from '../stores/session'
import DeskArt from '../shared/DeskArt.vue'
import App from '../App.vue'
const ready = ref(false),
  busy = ref(true),
  error = ref(''),
  username = ref(''),
  password = ref('')
onMounted(async () => {
  try {
    ready.value = await enter()
  } catch {
    error.value = '请重新登录'
  } finally {
    busy.value = false
  }
})
async function login() {
  busy.value = true
  error.value = ''
  try {
    ready.value = await enter(username.value.trim(), password.value)
  } catch (e) {
    error.value = (e as Error).message
  } finally {
    busy.value = false
    password.value = ''
  }
}
</script>
<template>
  <App v-if="ready" />
  <div v-else class="app journal login" :class="{ weeklyIssue: role !== 'admin' }">
    <section>
      <div class="between"><strong>LabTrace</strong><small>科研成长档案</small></div>
      <DeskArt :teaching="role !== 'admin'" />
      <h1>{{ portal }}</h1>
      <form @submit.prevent="login">
        <label
          >账号<input
            autocomplete="username"
            v-model.trim="username"
            placeholder="输入管理员分配的账号"
            required
        /></label>
        <label
          >密码<input type="password" autocomplete="current-password" v-model="password" required
        /></label>
        <small v-if="error" role="alert">{{ error }}</small>
        <button class="primary" :disabled="busy || !username || !password">登录</button>
      </form>
    </section>
  </div>
</template>
