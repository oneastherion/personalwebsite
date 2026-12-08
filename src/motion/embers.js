// The embers from the original site, behind the name. Rebuilt from its Three.js version (Particles.jsx, ember
// mode) without Three.js: 300 gold sparks in a 12 x 12 x 6 box, rising and swaying, seen through the same
// camera (75 degree field of view, 5 units back), drawn as square points with additive light, size shrinking
// with distance exactly as Three.js points do.
const N = 300
const GOLD = '201, 168, 76' // #c9a84c
const TAN = Math.tan((75 / 2) * (Math.PI / 180))

export function startEmbers(canvas) {
  const ctx = canvas.getContext('2d')
  const P = Array.from({ length: N }, () => {
    const x = (Math.random() - 0.5) * 12
    const z = (Math.random() - 0.5) * 6
    return { bx: x, by: (Math.random() - 0.5) * 12, bz: z, y: 0, vy: Math.random() * 0.02 + 0.005 }
  })
  P.forEach((p) => (p.y = p.by))
  let t = 0
  let last = 0
  let shown = 0
  let cleared = true
  let W = 1
  let H = 1
  let dpr = 1

  const size = () => {
    const r = canvas.getBoundingClientRect()
    dpr = Math.min(window.devicePixelRatio || 1, 2)
    W = r.width
    H = r.height
    const w = Math.round(W * dpr)
    const h = Math.round(H * dpr)
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
    }
  }

  return {
    // alpha 0..1: how strongly the embers show this frame (0 skips all work)
    draw(now, alpha) {
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016)
      last = now
      shown += (alpha - shown) * Math.min(1, dt * 4)
      if (shown < 0.004) {
        if (!cleared) {
          ctx.clearRect(0, 0, canvas.width, canvas.height)
          cleared = true
        }
        return
      }
      cleared = false
      t += dt
      size()
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, W, H)
      ctx.globalCompositeOperation = 'lighter'
      ctx.fillStyle = `rgba(${GOLD}, ${(0.7 * shown).toFixed(3)})`
      const f = H / 2 / TAN // projection, css px per unit at depth 1
      const step = dt * 60 // the original moved per frame at 60 fps
      for (let i = 0; i < N; i++) {
        const p = P[i]
        const x = p.bx + Math.sin(t * 0.5 + i) * 0.3
        p.y += p.vy * 0.8 * step
        const z = p.bz + Math.cos(t * 0.3 + i) * 0.2
        if (p.y > 6) {
          p.y = -6
          p.bx = (Math.random() - 0.5) * 12
        }
        const depth = 5 - z
        if (depth < 0.2) continue
        const sx = W / 2 + (x * f) / depth
        const sy = H / 2 - (p.y * f) / depth
        const s = Math.max(1, (0.04 * (H / 2)) / depth)
        if (sx < -s || sy < -s || sx > W + s || sy > H + s) continue
        ctx.fillRect(sx - s / 2, sy - s / 2, s, s)
      }
      ctx.globalCompositeOperation = 'source-over'
    },
  }
}
