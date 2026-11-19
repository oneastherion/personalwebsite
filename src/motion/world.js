// The world: a camera that flies through a chain of still scenes on a scroll timeline.
// Shots are either a scene's wide view or a close-up on one of its surfaces (the scroll, the book, a screen,
// the visor). Moving between two scenes goes through a portal in the first one. All cameras are similarities
// (uniform scale + translate, image px -> css px), so every move is an exponential zoom about a fixed point,
// which reads as one continuous dolly.
import { VERT, FRAG } from './shaders.js'

export const sim = (s, tx, ty) => ({ s, tx, ty })
export const compose = (a, b) => sim(a.s * b.s, a.s * b.tx + a.tx, a.s * b.ty + a.ty) // a(b(x))
export const inverse = (a) => sim(1 / a.s, -a.tx / a.s, -a.ty / a.s)
export const apply = (m, x, y) => [m.s * x + m.tx, m.s * y + m.ty]
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))
const smooth = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x))
const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2)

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

  // ---------------------------------------------------------------- GL setup
  const sh = (type, src) => {
    const s = gl.createShader(type)
    gl.shaderSource(s, src)
    gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s))
    return s
  }
  const prog = gl.createProgram()
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT))
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG))
  gl.linkProgram(prog)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog))
  gl.useProgram(prog)
  const vao = gl.createVertexArray()
  gl.bindVertexArray(vao)
  const buf = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buf)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const aPos = gl.getAttribLocation(prog, 'aPos')
  gl.enableVertexAttribArray(aPos)
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0)
  const U = {}
  const n = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS)
  for (let i = 0; i < n; i++) {
    const info = gl.getActiveUniform(prog, i)
    const key = info.name.replace(/\[0\]$/, '')
    U[key] = gl.getUniformLocation(prog, info.name)
  }
  gl.uniform1i(U.uTex, 0)
  gl.uniform1i(U.uTexA, 1)

  // ---------------------------------------------------------------- textures
  const tex = {}
  const blank = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, blank)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([14, 12, 10, 255]))
  const load = (id) => {
    const sc = scenes[id]
    if (!sc.src || tex[id]) return
    tex[id] = { ready: false, t: gl.createTexture() }
    const img = new Image()
    img.decoding = 'async'
    img.onload = () => {
      gl.bindTexture(gl.TEXTURE_2D, tex[id].t)
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img)
      gl.generateMipmap(gl.TEXTURE_2D)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      tex[id].ready = true
    }
    img.src = sc.src
  }
  // scenes in story order: the first two now, the rest one after another
  const order = [...new Set(timeline.map((k) => k[1]))].filter((id) => scenes[id].src)
  order.forEach((id, i) => setTimeout(() => load(id), i < 2 ? 0 : 350 * i))
  const bind = (unit, id) => {
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, tex[id]?.ready ? tex[id].t : blank)
  }

  // ---------------------------------------------------------------- viewport and cameras
  const V = { W: 1, H: 1, dpr: 1, top: 0, phone: false }
  const size = () => {
    const r = canvas.getBoundingClientRect()
    V.W = r.width
    V.H = r.height
    V.phone = V.W < 900
    V.dpr = Math.min(window.devicePixelRatio || 1, V.phone ? 2 : 1.5)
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
    else if (shot === 'wide') c = cover(id)
    else c = fit(id, scenes[id].shots[shot])
    shotCache.set(key, c)
    return c
  }

  // where the next scene sits inside this scene, as a map from next-scene image px to this-scene px
  const portalOf = (from, to) => {
    const p = scenes[from].portals[to]
    if (p.shape === 'counter') {
      return { ...p, poly: name.counter(), box: name.counterBox(V.W / V.H) }
    }
    const sc = scenes[from]
    if (p.shape === 'circle') {
      const r = p.r * sc.w
      return { ...p, c: [p.c[0] * sc.w, p.c[1] * sc.h], rpx: r, box: [p.c[0] * sc.w - r, p.c[1] * sc.h - r, 2 * r, 2 * r] }
    }
    return { ...p, box: px(from, p.rect), rpx: (p.radius || 0) * sc.w }
  }
  const portalMap = (from, to, portal, Cn) => {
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
  const frameAt = (T) => {
    const tl = timeline
    if (T <= tl[0][0]) T = tl[0][0]
    let i = 0
    while (i < tl.length - 2 && T >= tl[i + 1][0]) i++
    const [T0, s0, h0] = tl[i]
    const [T1, s1, h1] = tl[i + 1]
    const raw = clamp((T - T0) / (T1 - T0 || 1), 0, 1)
    const C0 = shotCam(s0, h0)
    if (s0 === s1) {
      const t = ease(raw)
      const C1 = shotCam(s1, h1)
      const Zt = expo(compose(C1, inverse(C0)), t)
      return { a: s0, camA: compose(Zt, C0), wide: wideness(h0) * (1 - t) + wideness(h1) * t, T }
    }
    const t = smooth(raw)
    const portal = portalOf(s0, s1)
    const Cn = shotCam(s1, h1)
    const P = portalMap(s0, s1, portal, Cn)
    const Zt = expo(compose(Cn, compose(inverse(P), inverse(C0))), t)
    const camA = compose(Zt, C0)
    return { a: s0, camA, b: s1, camB: compose(camA, P), t, portal, wide: wideness(h0) * (1 - t) + wideness(h1) * t, T }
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
  const setScene = (id, cam) => {
    const sc = scenes[id]
    gl.uniform1i(U.uIntro, sc.intro ? 1 : 0)
    gl.uniform2f(U.uSize, sc.w || 1, sc.h || 1)
    gl.uniform3f(U.uCam, cam.s, cam.tx, cam.ty)
    bind(0, id)
    setFx(sc.fx)
  }

  let pointer = [0, 0]
  let lean = [0, 0]
  window.addEventListener('pointermove', (e) => (pointer = [(e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1]), { passive: true })

  const draw = (f, now) => {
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

    // the intro glow follows the name
    const g = name ? name.glow() : [V.W / 2, V.H * 0.36, V.W * 0.3]
    const [gx, gy] = apply(scenes[f.a].intro ? camA : sim(1, 0, 0), g[0], g[1])
    gl.uniform3f(U.uGlow, gx, gy, g[2] * (scenes[f.a].intro ? camA.s : 1))
    // the glow behind the name dims as the camera dives into the A
    gl.uniform1f(U.uGlowA, scenes[f.a].intro && f.b ? 1 - smooth(f.t / 0.45) : 1)

    gl.disable(gl.BLEND)
    gl.uniform1i(U.uPass, 0)
    setScene(f.a, camA)
    gl.drawArrays(gl.TRIANGLES, 0, 3)

    if (f.b && f.t > 0) {
      const p = f.portal
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
      gl.uniform1i(U.uPass, 1)
      setScene(f.b, camB)
      gl.uniform1i(U.uIntroA, scenes[f.a].intro ? 1 : 0)
      gl.uniform2f(U.uSizeA, scenes[f.a].w || 1, scenes[f.a].h || 1)
      gl.uniform3f(U.uCamA, camA.s, camA.tx, camA.ty)
      bind(1, f.a)
      gl.uniform1f(U.uT, f.t)
      gl.uniform1i(U.uMode, p.mode === 'enhance' ? 1 : p.mode === 'glare' ? 2 : 0)
      gl.uniform3fv(U.uRim, p.rim || [1, 0.9, 0.7])
      if (p.shape === 'counter') {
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
    preload: load,
  }
}
