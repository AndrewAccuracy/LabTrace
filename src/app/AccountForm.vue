<!-- 本人资料与密码。图片先在浏览器裁切为 160 像素正方形，数据库只接收 JPEG。 -->
<script setup lang="ts">
import { ref } from 'vue'
import { accounts, self, api, logout } from '../stores/session'
import { useWorkspace } from '../stores/workspace'
import { useShell } from '../stores/shell'
const workspace = useWorkspace(),
  shell = useShell()
const name = ref(accounts.value[self].name),
  avatar = ref(accounts.value[self].avatar)
const old = ref(''),
  next = ref(''),
  error = ref('')
async function photo(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (!file) return
  try {
    if (file.size > 5000000) throw Error()
    const image = await createImageBitmap(file)
    const size = Math.min(image.width, image.height)
    const c = document.createElement('canvas')
    c.width = c.height = 160
    c.getContext('2d')!.drawImage(
      image,
      (image.width - size) / 2,
      (image.height - size) / 2,
      size,
      size,
      0,
      0,
      160,
      160,
    )
    avatar.value = c.toDataURL('image/jpeg', 0.86)
    image.close()
    error.value = ''
  } catch {
    error.value = '请选择 5 MB 以内的图片'
  }
}
async function save() {
  if (await workspace.commit('profile', { name: name.value, avatar: avatar.value })) {
    shell.close()
    shell.notify('个人资料已更新')
  }
}
async function password() {
  try {
    await api('password', { old: old.value, password: next.value })
    await logout()
  } catch (e) {
    error.value = (e as Error).message
  }
}
</script>
<template>
  <form @submit.prevent="save">
    <label>姓名<input v-model.trim="name" maxlength="32" required /></label>
    <div class="flex wrapline">
      <img v-if="avatar" class="avatar" :src="avatar" alt="新头像" /><label
        >上传头像<input type="file" accept="image/png,image/jpeg,image/webp" @change="photo"
      /></label>
      <button v-if="avatar" class="link" type="button" @click="avatar = ''">恢复默认</button>
    </div>
    <button class="primary">保存资料</button>
  </form>
  <details>
    <summary>修改登录密码</summary>
    <form @submit.prevent="password">
      <label
        >原密码<input type="password" required autocomplete="current-password" v-model="old" /></label
      ><label
        >新密码<input
          type="password"
          minlength="10"
          required
          autocomplete="new-password"
          v-model="next" /></label
      ><button class="outline">保存并重新登录</button>
    </form>
  </details>
  <p v-if="error" role="alert">{{ error }}</p>
</template>
