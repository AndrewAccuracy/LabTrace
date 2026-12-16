/* 图文手册生成器。运行 npm run guide，将 docs/guide.html 和现有截图打印为 PDF。 */
import { mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const output = new URL('../output/pdf/', import.meta.url)
await mkdir(output, { recursive: true })
const browser = await chromium.launch()
try {
  const page = await browser.newPage()
  await page.emulateMedia({ media: 'print' })
  await page.goto(new URL('../docs/guide.html', import.meta.url).href)
  await page.evaluate(async () => {
    await document.fonts.ready
    await Promise.all([...document.images].map((image) => image.decode()))
    for (const sheet of document.querySelectorAll('.sheet')) {
      const bottom = sheet.querySelector('footer').getBoundingClientRect().top
      const content = sheet.querySelector('main').getBoundingClientRect().bottom
      if (content > bottom - 10 || sheet.scrollWidth > sheet.clientWidth) {
        throw new Error('检查排版 · ' + sheet.querySelector('h1').innerText)
      }
    }
  })
  await page.pdf({
    path: fileURLToPath(new URL('LabTrace-Guide.pdf', output)),
    printBackground: true,
    preferCSSPageSize: true,
    tagged: true,
    outline: true,
  })
  console.log('已生成 output/pdf/LabTrace-Guide.pdf')
} finally {
  await browser.close()
}
