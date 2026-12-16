/* 浏览器入口。先注册 Pinia 供页面共享状态，再将根组件挂载到 index.html。 */
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import './styles/index.css'
createApp(App).use(createPinia()).mount('#app')
