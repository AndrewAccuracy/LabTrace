/** npm start 启动三端。默认只绑定本机，Docker 通过端口映射提供服务。 */
import { platform } from './platform.mjs'
process.umask(0o077)
const dir = process.env.LAB_DATA || '.labtrace/platform'
const { servers } = platform(dir, process.env)
const ports = ['STUDENT_PORT', 'TEACHER_PORT', 'ADMIN_PORT']
servers.forEach((server, i) => {
  const port = Number(process.env[ports[i]] || 8080 + i)
  server.listen(port, process.env.LAB_HOST || '127.0.0.1', () =>
    console.log(['学生端', '教师端', '管理端'][i], port),
  )
})
console.log('初始账号文件', dir + '/initial-accounts.txt')
