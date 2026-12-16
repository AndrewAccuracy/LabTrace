# 文档工具

[guide.mjs](guide.mjs) 用 Playwright 打开[手册源文件](../docs/guide.html)，等待字体和图片加载，检查正文与页脚距离，再输出[六页 PDF](../output/pdf/LabTrace-Guide.pdf)。

## 生成手册

在项目根目录执行 `npm ci`。本机缺少 Chromium 时执行 `npx playwright install chromium`。修改手册正文或图片后运行 `npm run guide`。

若界面有变化，先按[测试说明](../tests/README.md)刷新截图。构建完成后检查每页中文、页码和截图。若提示「检查排版」，按报错中的页标题调整内容或间距。生成工具使用 Node.js，不依赖 Python。

[返回项目首页](../README.md)
