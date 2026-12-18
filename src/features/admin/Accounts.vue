<!-- 账号签发、单次显示初始密码、重置和导师分配。密码重置后撤销旧会话。 -->
<script setup lang="ts">
import { computed, ref, onDeactivated } from 'vue'
import { accounts, api } from '../../stores/session'
import { useWorkspace } from '../../stores/workspace'
import Avatar from '../../shared/Avatar.vue'
const workspace = useWorkspace()
const teachers = computed(() => accounts.value.filter((u) => u.role === 'teacher'))
const mentor = ref(teachers.value[0]?.id),
  degree = ref('硕士'),
  username = ref(''),
  name = ref(''),
  error = ref(''),
  query = ref('')
const issued = ref<{ username: string; password: string }>()
onDeactivated(() => {
  issued.value = undefined
})
const busy = ref(false)
async function run(op: string, body: object) {
  if (busy.value) return
  busy.value = true
  error.value = ''
  try {
    const data = await api<{ credentials?: typeof issued.value }>(op, body)
    issued.value = data.credentials
    await workspace.refresh()
    if (op === 'create') username.value = name.value = ''
  } catch (e) {
    error.value = (e as Error).message
  } finally {
    busy.value = false
  }
}
function reset(id: number) {
  if (confirm('重置 ' + accounts.value[id].name + ' 的密码并退出其已登录设备？'))
    void run('reset', { id })
}
</script>
<template>
  <div class="admin-columns">
    <section>
      <div class="between wrapline">
        <h2>账号名册</h2>
        <input class="desk-search" v-model="query" placeholder="搜索姓名或账号" />
      </div>
      <div
        v-for="u in accounts.filter((u) => (u.name + u.username + u.degree).includes(query))"
        :key="u.id"
        class="account-line"
      >
        <Avatar :id="u.id" /><span class="fill"
          ><strong>{{ u.name }}</strong
          ><small
            >{{ u.username }} · {{ u.degree || (u.role === 'teacher' ? '指导老师' : '管理员') }}</small
          ></span
        >
        <select
          v-if="u.role === 'student'"
          :value="u.mentor"
          :aria-label="u.name + '的导师'"
          @change="
            run('mentor', { id: u.id, mentor: Number(($event.target as HTMLSelectElement).value) })
          "
        >
          <option v-for="t in teachers" :key="t.id" :value="t.id">{{ t.name }}</option>
        </select>
        <button v-if="u.role !== 'admin'" class="link" @click="reset(u.id)">重置密码</button>
      </div>
    </section>
    <form
      class="paper-inset"
      @submit.prevent="
        run('create', {
          username,
          name,
          degree,
          mentor,
          role: degree === '教师' ? 'teacher' : 'student',
        })
      "
    >
      <h2>创建账号</h2>
      <label>姓名<input v-model.trim="name" required maxlength="32" /></label>
      <label
        >账号<input
          v-model.trim="username"
          required
          placeholder="3 至 32 位英文、数字、_ 或 -"
          maxlength="32"
      /></label>
      <label
        >身份<select v-model="degree">
          <option>硕士</option>
          <option>博士</option>
          <option>教师</option>
        </select></label
      >
      <label v-if="degree !== '教师'"
        >指导老师<select required v-model="mentor">
          <option v-for="t in teachers" :key="t.id" :value="t.id">{{ t.name }}</option>
        </select></label
      >
      <button class="primary" :disabled="busy">生成账号和密码</button>
      <p v-if="error" role="alert">{{ error }}</p>
      <div v-if="issued" class="issued" role="status">
        <strong>{{ issued.username }}</strong
        ><code>{{ issued.password }}</code
        ><small>初始密码仅显示一次。请单独交给本人并提醒修改。</small
        ><button type="button" class="link" @click="issued = undefined">已记录，隐藏</button>
      </div>
    </form>
  </div>
</template>
