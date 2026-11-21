// Opens each card's detail sheet where the card sits in its scene (lab monitor, visor), taps close, and checks
// it closed. Screenshots go to <outDir>. Usage: node scripts/sheetcheck.mjs <outDir>
import { chromium } from 'playwright-core'
import { spawn } from 'node:child_process'
import { mkdirSync } from 'node:fs'
const out = process.argv[2] || 'shots'
mkdirSync(out, { recursive: true })
const server = spawn('npx', ['vite', 'preview', '--port', '4176', '--strictPort'], { stdio: 'ignore' })
await new Promise((r) => setTimeout(r, 2500))
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] })
const sizes = { m: { width: 390, height: 844, mobile: true }, d: { width: 1440, height: 900, mobile: false } }
const cases = [
  ['utsw', 3.3],
  ['thermal', 3.56],
  ['astherion', 4.93],
]
const results = []
for (const [sk, vp] of Object.entries(sizes)) {
  const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, isMobile: vp.mobile, hasTouch: vp.mobile })
  const page = await ctx.newPage()
  await page.goto('http://localhost:4176/', { waitUntil: 'networkidle' })
  await page.waitForTimeout(3000)
  await page.evaluate(() => (window.__snapStory = true))
  for (const [id, T] of cases) {
    await page.evaluate((T) => {
      const ids = ['top', 'chronicle', 'arsenal', 'campaigns', 'astherion', 'frontier']
      const els = ids.map((i) => document.getElementById(i))
      const tops = els.map((e) => e.getBoundingClientRect().top + scrollY)
      const spans = els.map((e, i) => (i === els.length - 1 ? e.offsetHeight - innerHeight : tops[i + 1] - tops[i]))
      const i = Math.min(Math.floor(T), 5)
      window.scrollTo(0, tops[i] + (T - i) * spans[i])
    }, T)
    await page.waitForTimeout(900)
    const card = page.locator(`[data-patch="${id}"] .card`)
    // bring the card into the visible part of its surface the way a reader would: by focusing it
    await card.focus()
    await page.waitForTimeout(700)
    await card.click({ timeout: 4000 }).catch(async () => {
      await card.press('Enter')
    })
    await page.waitForTimeout(1200)
    const open = await page.locator(`#panel-${id} .sheet`).isVisible()
    const inBody = await page.evaluate((id) => document.getElementById('panel-' + id)?.parentElement === document.body, id)
    await page.screenshot({ path: `${out}/${sk}-${id}-open.png` })
    await page.locator(`#panel-${id} .sheet__close`).click({ timeout: 4000 }).catch((e) => results.push(`${sk} ${id}: close click failed ${e.message.split('\n')[0]}`))
    await page.waitForTimeout(600)
    const closed = !(await page.locator(`#panel-${id} .sheet`).isVisible())
    // and once more, closing with a tap on the dimmed scene
    await card.click({ timeout: 4000 }).catch(() => card.press('Enter'))
    await page.waitForTimeout(900)
    await page.mouse.click(20, vp.height / 2)
    await page.waitForTimeout(600)
    const closed2 = !(await page.locator(`#panel-${id} .sheet`).isVisible())
    results.push(`${sk} ${id}: open=${open} movedToBody=${inBody} closedByButton=${closed} closedByScrim=${closed2}`)
  }
  await ctx.close()
}
await browser.close()
server.kill()
console.log(results.join('\n'))
