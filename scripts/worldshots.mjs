// Screenshots along the story timeline (T: section i runs from i to i + 1), desktop and phone.
// Usage: node scripts/worldshots.mjs <outDir> [sizes: d,m] [T,T,...]
import { chromium } from 'playwright-core'
import { spawn } from 'node:child_process'
import { mkdirSync } from 'node:fs'
const out = process.argv[2] || 'shots'
const which = (process.argv[3] || 'd,m').split(',')
const Ts = (process.argv[4] || '0,0.35,0.7,0.9,1.0,1.14,1.3,1.6,1.86,1.93,2.1,2.3,2.44,2.56,2.8,2.92,3.1,3.4,3.7,3.9,3.97,4.1,4.17,4.24,4.4,4.6,4.85,5.2,5.6').split(',').map(Number)
mkdirSync(out, { recursive: true })
const server = spawn('npx', ['vite', 'preview', '--port', '4175', '--strictPort'], { stdio: 'ignore' })
const base = 'http://localhost:4175'
await new Promise((r) => setTimeout(r, 2500))
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] })
const sizes = { m: { width: 390, height: 844, mobile: true }, d: { width: 1440, height: 900, mobile: false } }
const errors = []
for (const sk of which) {
  const vp = sizes[sk]
  const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: 1, isMobile: vp.mobile, hasTouch: vp.mobile })
  const page = await ctx.newPage()
  page.on('console', (m) => m.type() === 'error' && errors.push(`${sk}: ${m.text()}`))
  page.on('pageerror', (e) => errors.push(`${sk} pageerror: ${e.message}`))
  await page.goto(base + '/', { waitUntil: 'networkidle' })
  await page.waitForTimeout(3500)
  await page.evaluate(() => (window.__snapStory = true))
  const on = await page.evaluate(() => document.documentElement.className)
  console.log(sk, 'html class:', on)
  for (const T of Ts) {
    await page.evaluate((T) => {
      const ids = ['top', 'chronicle', 'arsenal', 'campaigns', 'astherion', 'frontier']
      const els = ids.map((id) => document.getElementById(id))
      const tops = els.map((el) => el.getBoundingClientRect().top + scrollY)
      const spans = els.map((el, i) => (i === els.length - 1 ? el.offsetHeight - innerHeight : tops[i + 1] - tops[i]))
      const i = Math.min(Math.floor(T), 5)
      window.scrollTo(0, tops[i] + (T - i) * spans[i])
    }, T)
    await page.waitForTimeout(900)
    await page.screenshot({ path: `${out}/${sk}-T${T.toFixed(2)}.png` })
  }
  await ctx.close()
}
await browser.close()
server.kill()
console.log(errors.length ? errors.join('\n') : 'no errors')
