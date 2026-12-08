// The world: a camera that flies through a chain of still scenes on a scroll timeline.
// Shots are either a scene's wide view or a close-up on one of its surfaces (the scroll, the book, a screen,
// the visor). Moving between two scenes goes through a portal in the first one; moving back out of a scene
// that sits inside another (the book close-up) plays the same portal in reverse. All cameras are similarities
// (uniform scale + translate, image px -> css px), so every move is an exponential zoom about a fixed point,
// which reads as one continuous dolly.
import { VERT, FRAG } from './shaders.js'

// Cameras are similarities x' = s * x + t. One move (screen into screen) briefly needs a different vertical
// scale, carried as an optional `sy`; everything else is uniform.
export const sim = (s, tx, ty) => ({ s, tx, ty })
const sY = (m) => (m.sy === undefined ? m.s : m.sy)
export const compose = (a, b) => {
  // a(b(x))
  const r = sim(a.s * b.s, a.s * b.tx + a.tx, sY(a) * b.ty + a.ty)
  if (a.sy !== undefined || b.sy !== undefined) r.sy = sY(a) * sY(b)
  return r
}
export const inverse = (a) => {
  const r = sim(1 / a.s, -a.tx / a.s, -a.ty / sY(a))
  if (a.sy !== undefined) r.sy = 1 / a.sy
  return r
}
export const apply = (m, x, y) => [m.s * x + m.tx, sY(m) * y + m.ty]
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))
const smooth = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x))
const MODES = { veil: 0, enhance: 1, glare: 2, light: 3, display: 4, swap: 5, glitch: 6 }
// a gentle sine in-out: moves start and settle softly without the long dead ends of a cubic
const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : 0.5 - 0.5 * Math.cos(Math.PI * x))

// Z^t for a similarity Z: an exponential zoom about Z's fixed point (or a straight pan when Z has no zoom)
function expo(Z, t) {
  if (Math.abs(1 - Z.s) < 1e-4) return sim(1, Z.tx * t, Z.ty * t)
  const S = Math.pow(Z.s, t)
  const qx = Z.tx / (1 - Z.s)
  const qy = Z.ty / (1 - Z.s)
  return sim(S, qx * (1 - S), qy * (1 - S))
}

export function createWorld(canvas, data, { name } = {}) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, premultipliedAlpha: true, powerPreference: 'high-performance' })
  if (!gl) return null
  const { scenes, timeline } = data

  // ---------------------------------------------------------------- GL setup (rebuilt if the context is lost)
  const sh = (type, src) => {
    const s = gl.createShader(type)
    gl.shaderSource(s, src)
    gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s))
    return s
  }
  let U = {}
  let blank = null
  const setup = () => {
    const prog = gl.createProgram()
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT))
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG))
    gl.linkProgram(prog)
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog))
    gl.useProgram(prog)
    gl.bindVertexArray(gl.createVertexArray())
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    const aPos = gl.getAttribLocation(prog, 'aPos')
    gl.enableVertexAttribArray(aPos)
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0)
    U = {}
    const n = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS)
    for (let i = 0; i < n; i++) {
      const info = gl.getActiveUniform(prog, i)
      U[info.name.replace(/\[0\]$/, '')] = gl.getUniformLocation(prog, info.name)
    }
    gl.uniform1i(U.uTex, 0)
    gl.uniform1i(U.uVid, 1)
    blank = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, blank)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([14, 12, 10, 255]))
  }
  setup()

  // ---------------------------------------------------------------- textures
  // Only the scenes around the camera are kept on the GPU (phones have little memory to spare): the one in
  // view, the one before it and the two after it. The rest are released and decoded again when needed.
  let tex = {}
  const load = (id) => {
    const sc = scenes[id]
    if (!sc.src || tex[id]) return
    const entry = { ready: false, t: null }
    tex[id] = entry
    const img = new Image()
    img.decoding = 'async'
    img.onload = () => {
      if (tex[id] !== entry || gl.isContextLost()) return
      entry.t = gl.createTexture()
      gl.bindTexture(gl.TEXTURE_2D, entry.t)
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img)
      gl.generateMipmap(gl.TEXTURE_2D)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      entry.ready = true
    }
    img.src = sc.src
  }
  const release = (id) => {
    const e = tex[id]
    if (!e) return
    if (e.t && !gl.isContextLost()) gl.deleteTexture(e.t)
    delete tex[id]
  }
  // scenes in story order
  const order = [...new Set(timeline.map((k) => k[1]))]
  let around = null
  const retain = (id) => {
    if (id === around) return
    around = id
    const i = Math.max(0, order.indexOf(id))
    const keep = new Set(order.slice(Math.max(0, i - 1), i + 3))
    Object.keys(tex).forEach((k) => !keep.has(k) && release(k))
    Object.keys(clips).forEach((k) => !keep.has(k) && dropClip(k))
    ;[order[i], order[i + 1]].forEach((k) => k && clip(k))
    // nearest first
    ;[order[i], order[i + 1], order[i - 1], order[i + 2]].forEach((k, n) => k && setTimeout(() => keep.has(k) && around === id && load(k), n * 120))
  }
  const bind = (unit, id) => {
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, tex[id]?.ready ? tex[id].t : blank)
  }

  // ---------------------------------------------------------------- living scenes
  // A wide shot plays a short clip of its own still: the same frame, looping (its first and last frames are
  // the still), so the scene breathes. The clip is lower resolution than the still, so as the camera moves in
  // the sharp still takes over. Clips load only for the scenes around the camera and play only while seen.
  const clips = {}
  const clip = (id) => {
    const sc = scenes[id]
    if (!sc.video) return null
    if (clips[id]) return clips[id]
    const v = document.createElement('video')
    v.muted = true
    v.defaultMuted = true
    v.setAttribute('muted', '')
    v.setAttribute('playsinline', '')
    v.playsInline = true
    v.loop = true
    v.preload = 'auto'
    v.crossOrigin = 'anonymous'
    v.src = sc.video
    // iOS plays inline video reliably only when it is in the document; it stays invisible
    v.setAttribute('aria-hidden', 'true')
    v.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;opacity:0;pointer-events:none;z-index:-1'
    document.body.appendChild(v)
    const c = { v, t: gl.createTexture(), ready: false, fresh: false, shown: 0, playing: false }
    gl.bindTexture(gl.TEXTURE_2D, c.t)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    const onFrame = () => {
      c.fresh = true
      if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(onFrame)
    }
    if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(onFrame)
    clips[id] = c
    return c
  }
  const dropClip = (id) => {
    const c = clips[id]
    if (!c) return
    c.v.pause()
    c.v.removeAttribute('src')
    c.v.load()
    c.v.remove()
    if (!gl.isContextLost()) gl.deleteTexture(c.t)
    delete clips[id]
  }
  // upload the clip's newest frame; returns whether it has a picture to show
  const clipFrame = (c) => {
    const v = c.v
    if (v.readyState < 2) return c.ready
    if (!c.fresh && c.ready && v.requestVideoFrameCallback) return true
    gl.activeTexture(gl.TEXTURE1)
    gl.bindTexture(gl.TEXTURE_2D, c.t)
    try {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, v)
      c.ready = true
      c.fresh = false
    } catch (e) {
      return c.ready
    }
    return true
  }
  const playOnly = (ids) => {
    Object.entries(clips).forEach(([id, c]) => {
      const want = ids.includes(id)
      if (want && !c.playing) {
        c.playing = true
        const p = c.v.play()
        if (p && p.catch) p.catch(() => (c.playing = false))
      } else if (!want && c.playing) {
        c.playing = false
        c.v.pause()
      }
    })
  }

  // a lost context (iOS reclaims GPU memory under pressure) is rebuilt when the browser gives it back
  let lost = false
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault()
    lost = true
  })
  canvas.addEventListener('webglcontextrestored', () => {
    Object.keys(clips).forEach(dropClip)
    tex = {}
    around = null
    setup()
    lost = false
  })

  // ---------------------------------------------------------------- viewport and cameras
  const V = { W: 1, H: 1, dpr: 1, top: 0, phone: false }
  // phones start at 2x and step down to 1.5x if frames keep running long, so scrolling stays fluid
  let dprCap = 2
  let slow = 0
  let lastNow = 0
  const pace = (now) => {
    const dt = lastNow ? now - lastNow : 16
    lastNow = now
    if (dt > 26 && dt < 200) slow++
    else if (slow > 0) slow -= 0.25
    if (slow > 40 && dprCap > 1.5) {
      dprCap = 1.5
      slow = 0
    }
  }
  const size = () => {
    const r = canvas.getBoundingClientRect()
    V.W = r.width
    V.H = r.height
    V.phone = V.W < 900
    V.dpr = Math.min(window.devicePixelRatio || 1, V.phone ? dprCap : 1.5)
    V.top = V.phone ? 60 : 70
    const w = Math.round(V.W * V.dpr)
    const h = Math.round(V.H * V.dpr)
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
    }
  }

  const px = (id, r) => {
    const sc = scenes[id]
    return [r[0] * sc.w, r[1] * sc.h, r[2] * sc.w, r[3] * sc.h]
  }
  // a scene's wide shot covers the screen and keeps its focus point in view
  const cover = (id) => {
    const sc = scenes[id]
    const s = Math.max(V.W / sc.w, V.H / sc.h)
    return sim(s, clamp(V.W / 2 - s * sc.focus[0] * sc.w, V.W - s * sc.w, 0), clamp(V.H / 2 - s * sc.focus[1] * sc.h, V.H - s * sc.h, 0))
  }
  // a rect filling the whole screen (cropping its longer side)
  const coverRect = (id, r) => {
    const [x, y, w, h] = px(id, r)
    const s = Math.max(V.W / w, V.H / h)
    return sim(s, V.W / 2 - s * (x + w / 2), V.H / 2 - s * (y + h / 2))
  }
  // a close-up fits a rect into the screen below the header
  const fit = (id, r) => {
    const [x, y, w, h] = px(id, r)
    const availW = V.W * (V.phone ? 0.96 : 0.9)
    const availH = (V.H - V.top) * (V.phone ? 0.9 : 0.9)
    const s = Math.min(availW / w, availH / h)
    const cx = V.W / 2
    const cy = V.top + (V.H - V.top) / 2
    return sim(s, cx - s * (x + w / 2), cy - s * (y + h / 2))
  }
  const shotCache = new Map()
  const shotCam = (id, shot) => {
    const key = id + '/' + shot
    if (shotCache.has(key)) return shotCache.get(key)
    let c
    if (scenes[id].intro) c = sim(1, 0, 0)
    // 'cover' frames like 'wide' but holds still (no breathing), for reading
    else if (shot === 'wide' || shot === 'cover') c = cover(id)
    else if (scenes[id].shots[shot].cover) c = coverRect(id, scenes[id].shots[shot].cover)
    else c = fit(id, scenes[id].shots[shot])
    shotCache.set(key, c)
    return c
  }

  // where the next scene sits inside this scene, as a map from next-scene image px to this-scene px
  const portalOf = (from, to) => {
    const p = scenes[from].portals[to]
    if (p.shape === 'counter') {
      const box = name.counterBox(V.W / V.H)
      return { ...p, poly: name.counter(), box, band: box[2] * 0.32 }
    }
    const sc = scenes[from]
    if (p.shape === 'circle') {
      const r = p.r * sc.w
      return { ...p, c: [p.c[0] * sc.w, p.c[1] * sc.h], rpx: r, band: r * 0.25, box: [p.c[0] * sc.w - r, p.c[1] * sc.h - r, 2 * r, 2 * r] }
    }
    const box = px(from, p.rect)
    // a screen partly hidden behind something in front of it is a polygon: only its visible part opens
    const poly = p.poly ? p.poly.map(([x, y]) => [x * sc.w, y * sc.h]) : null
    return { ...p, box, poly, rpx: (p.radius || 0) * sc.w, band: Math.min(box[2], box[3]) * 0.12 }
  }
  const portalMap = (from, to, portal, Cn) => {
    if (portal.alignRect) {
      // screen to screen: the next scene's own screen covers this one exactly
      const b = scenes[to]
      const [lx, ly, lw, lh] = portal.box
      const r = portal.alignRect
      const [rx, ry, rw, rh] = [r[0] * b.w, r[1] * b.h, r[2] * b.w, r[3] * b.h]
      const k = Math.max(lw / rw, lh / rh)
      return sim(k, lx + lw / 2 - k * (rx + rw / 2), ly + lh / 2 - k * (ry + rh / 2))
    }
    if (portal.align) {
      // the next scene's anchor circle lands exactly on this scene's circle
      const a = scenes[from]
      const b = scenes[to]
      const k = (portal.r * a.w) / (portal.align.r * b.w)
      return sim(k, portal.c[0] - k * portal.align.c[0] * b.w, portal.c[1] - k * portal.align.c[1] * b.h)
    }
    // otherwise the next scene's own opening shot, shrunk to cover the portal's box
    const [bx, by, bw, bh] = portal.box
    const s = Math.max(bw / V.W, bh / V.H)
    const S = sim(s, bx + bw / 2 - (s * V.W) / 2, by + bh / 2 - (s * V.H) / 2)
    return compose(S, Cn)
  }

  // ---------------------------------------------------------------- the timeline
  const wideness = (shot) => (shot === 'wide' ? 1 : 0)
  const centre = () => [V.W / 2, V.top + (V.H - V.top) / 2]

  // the scene behind the A: it always fills the opening (covering the part of it that is on screen), so it
  // sits deeper than the letter and moves a little slower, and it lands exactly on its own shot at the end
  const behind = (camA, portal, Cn, fallback) => {
    const pts = portal.poly.map(([x, y]) => apply(camA, x, y))
    const xs = pts.map((q) => q[0])
    const ys = pts.map((q) => q[1])
    const x0 = Math.max(0, Math.min(...xs))
    const x1 = Math.min(V.W, Math.max(...xs))
    const y0 = Math.max(0, Math.min(...ys))
    const y1 = Math.min(V.H, Math.max(...ys))
    let w = x1 - x0
    let h = y1 - y0
    if (w <= 0 || h <= 0) return fallback
    if (w / h < V.W / V.H) w = (h * V.W) / V.H
    else h = (w * V.H) / V.W
    const s = Math.min(1, w / V.W)
    const cx = (x0 + x1) / 2
    const cy = (y0 + y1) / 2
    return compose(sim(s, cx - (s * V.W) / 2, cy - (s * V.H) / 2), Cn)
  }

  // the move from a parent scene into a child scene through the parent's portal, at progress t
  const through = (parent, hP, child, hC, t) => {
    const portal = portalOf(parent, child)
    const C0 = shotCam(parent, hP)
    const Cn = shotCam(child, hC)
    if (portal.mode === 'light') {
      // into the sun: centre it and keep going until it is far past the edges of the screen
      const [cx, cy] = centre()
      const s = (Math.hypot(V.W, V.H) * 3) / portal.rpx
      const Cend = sim(s, cx - s * portal.c[0], cy - s * portal.c[1])
      const camA = compose(expo(compose(Cend, inverse(C0)), t), C0)
      // the next scene comes out of the light, settling from a little too close
      const u = smooth((t - 0.5) / 0.45)
      const k = 1 + 0.22 * (1 - u) * (1 - u)
      const camB = compose(sim(k, cx * (1 - k), cy * (1 - k)), Cn)
      return { camA, camB, portal }
    }
    if (portal.mode === 'glitch') {
      // screen into screen. The next scene's screen is stretched to fit this screen exactly, edge to edge (its
      // glass is a plain dark blue, so the stretch never shows), while the camera dives into this screen until
      // its glass covers the whole view. Then, with nothing but glass on screen, the next scene settles to its
      // own proportions and its own shot of the same glass, ready to pull back into the room.
      const b = scenes[child]
      const [lx, ly, lw, lh] = portal.box
      const r = portal.alignRect
      const [sx, sy, sw, sh] = [r[0] * b.w, r[1] * b.h, r[2] * b.w, r[3] * b.h]
      const kx = lw / sw
      const ky = lh / sh
      const Pa = { s: kx, sy: ky, tx: lx - kx * sx, ty: ly - ky * sy }
      const Cend = coverRect(parent, portal.dive || [lx / scenes[parent].w, ly / scenes[parent].h, lw / scenes[parent].w, lh / scenes[parent].h])
      const camA = compose(expo(compose(Cend, inverse(C0)), t), C0)
      const Ba = compose(camA, Pa)
      const w = smooth((t - 0.84) / 0.16)
      const lerp = (a, c) => a + (c - a) * w
      const camB = { s: Math.exp(lerp(Math.log(Ba.s), Math.log(Cn.s))), sy: Math.exp(lerp(Math.log(Ba.sy), Math.log(Cn.s))), tx: lerp(Ba.tx, Cn.tx), ty: lerp(Ba.ty, Cn.ty) }
      return { camA, camB, portal }
    }
    const P = portalMap(parent, child, portal, Cn)
    const camA = compose(expo(compose(Cn, compose(inverse(P), inverse(C0))), t), C0)
    let camB = compose(camA, P)
    if (portal.shape === 'counter') camB = behind(camA, portal, Cn, camB)
    return { camA, camB, portal }
  }

  const frameAt = (T) => {
    const tl = timeline
    if (T <= tl[0][0]) T = tl[0][0]
    let i = 0
    while (i < tl.length - 2 && T >= tl[i + 1][0]) i++
    const [T0, s0, h0] = tl[i]
    const [T1, s1, h1] = tl[i + 1]
    const raw = clamp((T - T0) / (T1 - T0 || 1), 0, 1)
    if (s0 === s1) {
      const t = ease(raw)
      const C0 = shotCam(s0, h0)
      const C1 = shotCam(s1, h1)
      const Zt = expo(compose(C1, inverse(C0)), t)
      return { a: s0, camA: compose(Zt, C0), wide: wideness(h0) * (1 - t) + wideness(h1) * t, T }
    }
    const t = smooth(raw)
    const wide = wideness(h0) * (1 - t) + wideness(h1) * t
    if (scenes[s0].portals?.[s1]) {
      const m = through(s0, h0, s1, h1, t)
      return { a: s0, camA: m.camA, b: s1, camB: m.camB, t, portal: m.portal, wide, T }
    }
    // back out of a scene that sits inside the next one: the same move, played in reverse
    const m = through(s1, h1, s0, h0, 1 - t)
    return { a: s1, camA: m.camA, b: s0, camB: m.camB, t: 1 - t, portal: m.portal, wide, T, reverse: true }
  }

  // ---------------------------------------------------------------- drawing
  const setFx = (fx = {}) => {
    const L = fx.lights || []
    gl.uniform1i(U.uLights, L.length)
    if (L.length) {
      gl.uniform4fv(U.uLight, L.flatMap((l) => [l[0], l[1], l[2], l[3]]))
      gl.uniform4fv(U.uLightCol, L.flatMap((l) => [...l[4], l[5] || 0]))
    }
    const W = fx.waves || []
    gl.uniform1i(U.uWaves, W.length)
    if (W.length) {
      gl.uniform4fv(U.uWave, W.flatMap((w) => w.slice(0, 4)))
      gl.uniform4fv(U.uWaveP, W.flatMap((w) => w.slice(4, 8)))
    }
    const m = fx.mist || [0, 0, 0, 0]
    gl.uniform4f(U.uMist, m[0], m[1], m[2], m[3])
    gl.uniform3fv(U.uMistCol, fx.mistCol || [0, 0, 0])
    const tw = fx.twinkle || []
    gl.uniform1i(U.uTwinkles, tw.length)
    if (tw.length) gl.uniform4fv(U.uTwinkle, tw.flat())
    gl.uniform2fv(U.uTwinkleP, fx.twinkleP || [0.6, 0])
    gl.uniform4fv(U.uSwirl, fx.swirl || [0, 0, 0, 0])
  }
  // how much of a scene's clip shows under a camera: all of it on the wide shot (and smaller, inside a
  // portal), none once the camera is 60% closer than the wide shot
  const vidMix = (id, cam) => {
    const c = clips[id]
    if (!c) return 0
    const k = cam.s / shotCam(id, 'wide').s
    const want = 1 - smooth((k - 1.12) / 0.5)
    if (want <= 0) return 0
    if (!clipFrame(c)) return 0
    // ease in the first time it has a picture
    c.shown = Math.min(1, c.shown + 0.06)
    return want * c.shown
  }
  const setScene = (id, cam) => {
    const sc = scenes[id]
    const mix = vidMix(id, cam)
    gl.uniform1f(U.uVidMix, mix)
    if (mix > 0) {
      // the clip covers the still with a sliver trimmed off its longer side
      const r = sc.w >= sc.h ? [0.00781, 0, 0.98438, 1] : [0, 0.00781, 1, 0.98438]
      gl.uniform4f(U.uVidRect, r[0], r[1], r[2], r[3])
      gl.activeTexture(gl.TEXTURE1)
      gl.bindTexture(gl.TEXTURE_2D, clips[id].t)
    }
    gl.uniform1i(U.uIntro, sc.intro ? 1 : 0)
    gl.uniform2f(U.uSize, sc.w || 1, sc.h || 1)
    gl.uniform3f(U.uCam, cam.s, cam.tx, cam.ty)
    gl.uniform1f(U.uCamSY, cam.sy === undefined ? cam.s : cam.sy)
    bind(0, id)
    setFx(sc.fx)
  }

  let pointer = [0, 0]
  let lean = [0, 0]
  window.addEventListener('pointermove', (e) => (pointer = [(e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1]), { passive: true })

  const draw = (f, now) => {
    if (lost) return
    pace(now)
    retain(f.a)
    playOnly(document.hidden ? [] : [f.a, f.b].filter(Boolean))
    size()
    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.uniform2f(U.uRes, canvas.width, canvas.height)
    gl.uniform1f(U.uDpr, V.dpr)
    gl.uniform1f(U.uTime, now / 1000)

    // a slow breath and a little pointer lean, only on wide shots so close-ups hold still for reading
    lean = [lean[0] + (pointer[0] - lean[0]) * 0.05, lean[1] + (pointer[1] - lean[1]) * 0.05]
    const w = f.wide
    const b = 1 + 0.012 * w * Math.sin(now / 5200)
    const D = sim(b, (V.W / 2) * (1 - b) + lean[0] * 10 * w, (V.H / 2) * (1 - b) + lean[1] * 8 * w)
    const camA = compose(D, f.camA)
    const camB = f.camB ? compose(D, f.camB) : null
    f.camAd = camA
    f.camBd = camB

    // the black hole: it opens from its own shadow and grows to frame the last words
    const sv = scenes[f.a].void
    f.void = null
    if (sv && !f.b) {
      const g = smooth((f.T - sv.grow[0]) / (sv.grow[1] - sv.grow[0]))
      if (g > 0) {
        const sc = scenes[f.a]
        const [vx, vy] = apply(camA, sv.c[0] * sc.w, sv.c[1] * sc.h)
        const r0 = sv.r * sc.w * camA.s
        const rF = V.phone ? Math.min(V.W * 0.55, (V.H - V.top) * 0.42) : Math.min(V.W, V.H - V.top) * 0.4
        const r = r0 + (rF * (1 + 0.08 * smooth((f.T - sv.grow[1]) / 0.6)) - r0) * g
        f.void = { c: [vx, vy], r, g }
      }
    }
    gl.uniform4f(U.uVoid, 0, 0, 0, 0)

    // the intro glow follows the name
    const g = name ? name.glow() : [V.W / 2, V.H * 0.36, V.W * 0.3]
    const [gx, gy] = apply(scenes[f.a].intro ? camA : sim(1, 0, 0), g[0], g[1])
    gl.uniform3f(U.uGlow, gx, gy, g[2] * (scenes[f.a].intro ? camA.s : 1))
    // the glow behind the name dims as the camera dives into the A
    gl.uniform1f(U.uGlowA, scenes[f.a].intro && f.b ? 1 - smooth(f.t / 0.45) : 1)

    gl.disable(gl.BLEND)
    gl.uniform1i(U.uPass, 0)
    setScene(f.a, camA)
    if (f.void) gl.uniform4f(U.uVoid, f.void.c[0], f.void.c[1], f.void.r, Math.min(1, f.void.g * 3))
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    gl.uniform4f(U.uVoid, 0, 0, 0, 0)

    if (f.b && f.t > 0) {
      const p = f.portal
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
      gl.uniform1i(U.uPass, 1)
      setScene(f.b, camB)
      gl.uniform1f(U.uT, f.t)
      gl.uniform1i(U.uMode, MODES[p.mode] || 0)
      gl.uniform1f(U.uBand, Math.max(4, (p.band || 0) * camA.s))
      gl.uniform3fv(U.uRim, p.rim || [1, 0.9, 0.7])
      if (p.poly) {
        const pts = p.poly.map(([x, y]) => apply(camA, x, y))
        const cx = pts.reduce((s, q) => s + q[0], 0) / pts.length
        const cy = pts.reduce((s, q) => s + q[1], 0) / pts.length
        const size = Math.max(...pts.map((q) => q[1])) - Math.min(...pts.map((q) => q[1]))
        gl.uniform1i(U.uShape, 2)
        gl.uniform1i(U.uPolyN, pts.length)
        gl.uniform2fv(U.uPoly, pts.flat())
        gl.uniform4f(U.uPortal, cx, cy, size / 2, 0)
      } else if (p.shape === 'circle') {
        const [cx, cy] = apply(camA, p.c[0], p.c[1])
        gl.uniform1i(U.uShape, 0)
        gl.uniform4f(U.uPortal, cx, cy, p.rpx * camA.s, 0)
      } else {
        const [x, y] = apply(camA, p.box[0], p.box[1])
        gl.uniform1i(U.uShape, 1)
        gl.uniform4f(U.uPortal, x, y, p.box[2] * camA.s, p.box[3] * camA.s)
        gl.uniform1f(U.uRadius, p.rpx * camA.s)
      }
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }
  }

  return {
    V,
    frameAt,
    draw,
    shotCam,
    size,
    resize() {
      shotCache.clear()
      size()
    },
    retain,
  }
}
