// Frames from the middle of each zoom, where the next scene is opening inside the portal.
// Usage: node scripts/zoomshots.mjs <outDir> [base]
import { chromium } from 'playwright-core'
import { spawn } from 'node:child_process'
import { mkdirSync } from 'node:fs'
const out = process.argv[2] || 'shots'
mkdirSync(out, { recursive: true })
let base = process.argv[3]
let server
if (!base) {
  server = spawn('npx', ['vite', 'preview', '--port', '4174', '--strictPort'], { stdio: 'ignore' })
  base = 'http://localhost:4174'
  await new Promise((r) => setTimeout(r, 2500))
}
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox'] })
const sizes = { m: { width: 390, height: 844, mobile: true }, d: { width: 1440, height: 900, mobile: false } }
// the story clock for chapter i runs from i-1 to i while its top travels from 85% to 15% of the viewport
const ids = ['chronicle', 'arsenal', 'campaigns', 'astherion']
const errors = []
for (const [sk, vp] of Object.entries(sizes)) {
  const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: 1, isMobile: vp.mobile, hasTouch: vp.mobile })
  const page = await ctx.newPage()
  page.on('pageerror', (e) => errors.push(`${sk} pageerror: ${e.message}`))
  await page.goto(base + '/', { waitUntil: 'networkidle' })
  await page.waitForTimeout(2500)
  for (const [n, id] of ids.entries()) {
    for (const f of [0.3, 0.6, 0.85]) {
      await page.evaluate(([id, f]) => {
        const el = document.getElementById(id)
        const top = el.getBoundingClientRect().top + scrollY
        window.scrollTo(0, top - innerHeight * (0.85 - 0.7 * f))
      }, [id, f])
      await page.waitForTimeout(1400)
      await page.screenshot({ path: `${out}/${sk}-${n}${id}-${Math.round(f * 100)}.png` })
    }
  }
  await ctx.close()
}
await browser.close()
server?.kill()
console.log(errors.length ? errors.join('\n') : 'no page errors')
