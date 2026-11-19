// The name at the start: vector outlines from the display face, so the camera can fly into the A of JUAN at
// any zoom and stay sharp. The A's counter (the hole) is the first portal.
import NAME from './namePaths.json'
import { sim, compose, apply } from './world.js'

const CREAM = [246, 236, 214]
const GOLD = [196, 160, 98]
const BRONZE = [27, 21, 15]
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t))
// cream, warming to gold, then down to a dark bronze doorway as the A fills the screen
const tone = (t) => (t < 0.5 ? mix(CREAM, GOLD, t / 0.5) : mix(GOLD, BRONZE, (t - 0.5) / 0.5))

// is point q inside polygon pts
function inside(pts, x, y) {
  let c = false
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i]
    const [xj, yj] = pts[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c
  }
  return c
}

export function createName(svg) {
  const g = svg.querySelector('g')
  const stage = svg.parentElement
  const restViewBox = svg.getAttribute('viewBox')
  const w1 = NAME.lines[0].width
  // counter in font units, in the same frame as the drawn line 1 (centred on x = 0, baseline y = 0)
  const counterUnits = NAME.counter.map(([x, y]) => [x - w1 / 2, y])
  let base = sim(1, 0, 0)
  let counterCss = []
  let glow = [0, 0, 1]

  const measure = () => {
    svg.classList.remove('is-live')
    svg.setAttribute('viewBox', restViewBox)
    g.removeAttribute('transform')
    const r = svg.getBoundingClientRect()
    const st = stage.getBoundingClientRect()
    const [vx, vy, vw, vh] = restViewBox.split(/\s+/).map(Number)
    const s = Math.min(r.width / vw, r.height / vh)
    const ox = r.left - st.left + (r.width - vw * s) / 2 - vx * s
    const oy = r.top - st.top + (r.height - vh * s) / 2 - vy * s
    base = sim(s, ox, oy)
    counterCss = counterUnits.map(([x, y]) => apply(base, x, y))
    glow = [r.left - st.left + r.width / 2, r.top - st.top + r.height / 2, r.width * 0.42]
    svg.classList.add('is-live')
    svg.setAttribute('viewBox', `0 0 ${st.width} ${st.height}`)
  }
  measure()

  return {
    measure,
    glow: () => glow,
    counter: () => counterCss,
    // the largest rect with the screen's aspect that fits inside the counter, sitting on its bottom edge
    counterBox(aspect) {
      const pts = counterCss
      const yb = Math.max(...pts.map((q) => q[1]))
      const bottom = pts.filter((q) => Math.abs(q[1] - yb) < 0.5)
      const cx = bottom.reduce((s, q) => s + q[0], 0) / bottom.length
      const ok = (h) => {
        const w = aspect * h
        const x0 = cx - w / 2
        const y0 = yb - h * 1.02
        return [[x0, y0], [x0 + w, y0], [x0, yb - h * 0.02], [x0 + w, yb - h * 0.02]].every(([x, y]) => inside(pts, x, y))
      }
      let lo = 0
      let hi = yb - Math.min(...pts.map((q) => q[1]))
      for (let i = 0; i < 30; i++) {
        const mid = (lo + hi) / 2
        if (ok(mid)) lo = mid
        else hi = mid
      }
      const h = lo * 0.94
      const w = aspect * h
      return [cx - w / 2, yb - h * 1.03, w, h]
    },
    // cam: intro scene (rest css px) -> screen; t: how far into the A we are
    update(cam, t, visible) {
      if (!visible) {
        svg.style.visibility = 'hidden'
        return
      }
      svg.style.visibility = 'visible'
      const m = compose(cam, base)
      g.setAttribute('transform', `matrix(${m.s} 0 0 ${m.s} ${m.tx} ${m.ty})`)
      const c = tone(Math.min(1, Math.max(0, (t - 0.05) / 0.45)))
      g.style.fill = `rgb(${c[0]}, ${c[1]}, ${c[2]})`
    },
  }
}
