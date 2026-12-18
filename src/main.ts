/* 浏览器入口。先注册 Pinia 供页面共享状态，再将根组件挂载到 index.html。 */
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import './styles/index.css'
import Login from './app/Login.vue'
import { online } from './stores/session'
createApp(online ? Login : App)
  .use(createPinia())
  .mount('#app')
