/* 构建配置。npm run build 将样式和脚本内联到可离线使用的 dist/index.html。 */
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { viteSingleFile } from 'vite-plugin-singlefile'
export default defineConfig({ plugins: [vue(), viteSingleFile()] })
