// Zoom-through renderer. Each scene is one large still. Every scene has a portal (the sun, a book page,
// a monitor) and the next scene is drawn inside that portal at its own full resolution. Scrolling zooms
// the camera into the portal until the next scene fills the screen, so every zoom ends perfectly sharp.
//
// All transforms are similarities (uniform scale + translate): x' = s * x + t.
// For transition k: Z(1) = B[k+1] o (B[k] o P)^-1, and the camera zooms exponentially about Z's fixed
// point, which reads as one continuous dolly into the portal.

const sim = (s, tx, ty) => ({ s, tx, ty })
const compose = (a, b) => sim(a.s * b.s, a.s * b.tx + a.tx, a.s * b.ty + a.ty) // a(b(x))
const inverse = (a) => sim(1 / a.s, -a.tx / a.s, -a.ty / a.s)
const smooth = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x))
const ramp = (x, a, b) => smooth((x - a) / (b - a))

export function startScenes(canvas, scenes) {
  const ctx = canvas.getContext('2d')
  const imgs = scenes.map(() => null)
  let W = 1
  let H = 1
  let dpr = 1
  let clock = 0
  let shown = 0
  let px = 0
  let py = 0
  let tx = 0
  let ty = 0

  scenes.forEach((sc, i) => {
    if (!sc.src) return
    const img = new Image()
    img.decoding = 'async'
    img.onload = () => {
      imgs[i] = img
    }
    // the first scene first; the rest right after
    setTimeout(() => (img.src = sc.src), i <= 1 ? 0 : 400 * i)
  })

  const size = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2)
    const r = canvas.getBoundingClientRect()
    W = r.width
    H = r.height
    const w = Math.round(W * dpr)
    const h = Math.round(H * dpr)
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
    }
  }

  // image -> screen, covering the viewport and keeping the scene's focus point in view
  const base = (i) => {
    const sc = scenes[i]
    if (!sc.src) return sim(1, 0, 0) // the intro works in screen coordinates
    const iw = sc.w
    const ih = sc.h
    const s = Math.max(W / iw, H / ih)
    const f = sc.focus
    const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))
    return sim(s, clamp(W / 2 - s * f[0] * iw, W - s * iw, 0), clamp(H / 2 - s * f[1] * ih, H - s * ih, 0))
  }

  // a scene's portal as a box in that scene's own coordinates
  const portalBox = (i) => {
    const sc = scenes[i]
    const p = sc.portal
    if (!sc.src) {
      const r = Math.min(W, H) * p.r
      return { shape: 'circle', x: W / 2 - r, y: H * p.cy - r, w: 2 * r, h: 2 * r }
    }
    if (p.shape === 'circle') {
      const r = p.r * sc.w
      return { shape: 'circle', x: p.cx * sc.w - r, y: p.cy * sc.h - r, w: 2 * r, h: 2 * r }
    }
    return { shape: 'rect', x: p.x * sc.w, y: p.y * sc.h, w: p.w * sc.w, h: p.h * sc.h, radius: (p.radius || 0) * sc.w }
  }

  // next scene's image -> this scene's coordinates, covering the portal box
  const intoPortal = (box, next) => {
    const s = Math.max(box.w / next.w, box.h / next.h)
    const f = next.focus
    return sim(s, box.x + box.w / 2 - s * f[0] * next.w, box.y + box.h / 2 - s * f[1] * next.h)
  }

  const pathShape = (box, m) => {
    const x = m.s * box.x + m.tx
    const y = m.s * box.y + m.ty
    const w = m.s * box.w
    const h = m.s * box.h
    ctx.beginPath()
    if (box.shape === 'circle') ctx.arc(x + w / 2, y + h / 2, w / 2, 0, Math.PI * 2)
    else if (ctx.roundRect) ctx.roundRect(x, y, w, h, (box.radius || 0) * m.s)
    else ctx.rect(x, y, w, h)
  }

  const drawImg = (i, m, alpha = 1) => {
    const img = imgs[i]
    if (!img || alpha <= 0) return
    ctx.globalAlpha = alpha
    ctx.setTransform(dpr * m.s, 0, 0, dpr * m.s, dpr * m.tx, dpr * m.ty)
    ctx.drawImage(img, 0, 0, scenes[i].w, scenes[i].h)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.globalAlpha = 1
  }

  // the intro's sun: a soft gold disc with the first scene waiting inside it
  const drawSunGlow = (box, m, strength) => {
    const cx = m.s * (box.x + box.w / 2) + m.tx
    const cy = m.s * (box.y + box.h / 2) + m.ty
    const r = (m.s * box.w) / 2
    const g = ctx.createRadialGradient(cx, cy, r * 0.2, cx, cy, r * 1.6)
    g.addColorStop(0, `rgba(241, 229, 196, ${0.55 * strength})`)
    g.addColorStop(0.55, `rgba(220, 199, 149, ${0.28 * strength})`)
    g.addColorStop(1, 'rgba(220, 199, 149, 0)')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(cx, cy, r * 1.6, 0, Math.PI * 2)
    ctx.fill()
  }

  const render = (now) => {
    size()
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, W, H)
    shown += (clock - shown) * 0.12
    tx += (px - tx) * 0.05
    ty += (py - ty) * 0.05

    const last = scenes.length - 1
    const k = Math.max(0, Math.min(last, Math.floor(shown)))
    const t = smooth(Math.min(1, shown - k))
    // a slow breath and a little pointer parallax, so a held scene is never frozen
    const breath = 1 + 0.012 * Math.sin(now / 5200)
    const drift = sim(breath, W / 2 * (1 - breath) + tx * 10, H / 2 * (1 - breath) + ty * 8)

    if (k >= last) {
      // the final scene: a slow dive toward its point of interest
      const b = base(last)
      const sc = scenes[last]
      const q = sc.dive ? { x: b.s * sc.dive[0] * sc.w + b.tx, y: b.s * sc.dive[1] * sc.h + b.ty } : { x: W / 2, y: H / 2 }
      const S = Math.pow(sc.diveScale || 1.8, Math.min(1, shown - last))
      const z = sim(S, q.x * (1 - S), q.y * (1 - S))
      drawImg(last, compose(drift, compose(z, b)))
      raf = requestAnimationFrame(render)
      return
    }

    const next = scenes[k + 1]
    const Bk = base(k)
    const Bn = base(k + 1)
    const box = portalBox(k)
    const P = intoPortal(box, next)
    const Z1 = compose(Bn, inverse(compose(Bk, P)))
    // exponential zoom about the fixed point of Z1
    const S = Math.pow(Z1.s, t)
    const q = Math.abs(1 - Z1.s) > 1e-6 ? { x: Z1.tx / (1 - Z1.s), y: Z1.ty / (1 - Z1.s) } : { x: 0, y: 0 }
    const Zt = sim(S, q.x * (1 - S), q.y * (1 - S))
    const camK = compose(drift, compose(Zt, Bk))
    const camN = compose(camK, P)

    // this scene, fading only at the very end when it is already far off screen
    drawImg(k, camK, 1 - ramp(t, 0.9, 1))
    if (!scenes[k].src) drawSunGlow(box, camK, 1 - ramp(t, 0.5, 0.95))

    // the next scene inside the portal, appearing as the dive begins
    const reveal = scenes[k].src ? ramp(t, 0, 0.3) : ramp(t, 0, 0.12)
    if (reveal > 0 && imgs[k + 1]) {
      ctx.save()
      pathShape(box, camK)
      ctx.clip()
      drawImg(k + 1, camN, reveal)
      ctx.restore()
      // past the portal's edge, the next scene takes the whole screen
      drawImg(k + 1, camN, ramp(t, 0.72, 1))
    }
    raf = requestAnimationFrame(render)
  }

  const onMove = (e) => {
    px = (e.clientX / window.innerWidth) * 2 - 1
    py = (e.clientY / window.innerHeight) * 2 - 1
  }
  window.addEventListener('pointermove', onMove, { passive: true })
  let raf = requestAnimationFrame(render)
  document.addEventListener('visibilitychange', () => {
    cancelAnimationFrame(raf)
    if (!document.hidden) raf = requestAnimationFrame(render)
  })
  canvas.classList.add('is-on')
  return {
    set clock(v) {
      clock = v
    },
  }
}
