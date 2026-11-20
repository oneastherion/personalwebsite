// The climb: every scroll-linked effect on the page. Loaded after hydration, never in the way of content.
// Scroll position becomes a story position T (section i runs from T = i to i + 1). T drives the world camera
// (a WebGL zoom-through of still scenes), the name at the start, and the surfaces where each chapter's words
// sit inside its scene: the knight's scroll, the scholar's book, the lab screen and the astronaut's visor.
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { altitudeReadout } from './altitude.js'
import { createWorld, apply } from './world.js'
import { createName } from './name.js'
import { createBook } from './book.js'
import { DESKTOP, PHONE } from './sceneData.js'
import { startParticles } from './particles.js'

gsap.registerPlugin(ScrollTrigger)

const $ = (s, r = document) => r.querySelector(s)
const SECTIONS = ['top', 'chronicle', 'arsenal', 'campaigns', 'astherion', 'frontier']
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))
const smooth = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x))

function smoothScroll() {
  // wheel and trackpad glide; touch keeps the phone's own momentum scrolling
  const lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9, anchors: true, syncTouch: false })
  lenis.on('scroll', ScrollTrigger.update)
  gsap.ticker.add((t) => lenis.raf(t * 1000))
  gsap.ticker.lagSmoothing(0)
  window.addEventListener('patch-panel', (e) => (e.detail.open ? lenis.stop() : lenis.start()))
  return lenis
}

function progressLine() {
  const bar = $('.progress__bar')
  if (!bar) return
  const set = gsap.quickSetter(bar, 'scaleX')
  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: (s) => set(s.progress) })
}

// scroll y <-> story position T
function storyMap() {
  let tops = []
  let spans = []
  const measure = () => {
    const vh = window.innerHeight
    const els = SECTIONS.map((id) => document.getElementById(id))
    tops = els.map((el) => el.getBoundingClientRect().top + window.scrollY)
    spans = els.map((el, i) => (i === els.length - 1 ? Math.max(1, el.offsetHeight - vh) : tops[i + 1] - tops[i]))
  }
  measure()
  return {
    measure,
    T(y) {
      let i = 0
      while (i < tops.length - 1 && y >= tops[i + 1]) i++
      return i + clamp((y - tops[i]) / spans[i], 0, 1)
    },
    Y(T) {
      const i = clamp(Math.floor(T), 0, tops.length - 1)
      return tops[i] + (T - i) * spans[i]
    },
  }
}

// the portal's outline (a screen, or the part of it not hidden behind the scholar's gown) in a surface's own
// coordinates, as a CSS clip; it opens out to the whole surface as the camera passes through the glass
function clipToPortal(f, sx, sy, k, last) {
  const p = f.portal
  const cam = f.camAd
  const open = smooth((f.t - 0.7) / 0.25)
  const local = (x, y) => {
    const [X, Y] = apply(cam, x, y)
    return [(X - sx) / k, (Y - sy) / k]
  }
  const w = parseFloat(last.w) || 0
  const h = parseFloat((last.w || '').split('x')[1]) || 0
  if (p.poly && open === 0) return 'polygon(' + p.poly.map(([x, y]) => local(x, y).map((v) => v.toFixed(1) + 'px').join(' ')).join(', ') + ')'
  const [x0, y0] = local(p.box[0], p.box[1])
  const [x1, y1] = local(p.box[0] + p.box[2], p.box[1] + p.box[3])
  const e = 1 - open
  return `inset(${(y0 * e).toFixed(1)}px ${((w - x1) * e).toFixed(1)}px ${((h - y1) * e).toFixed(1)}px ${(x0 * e).toFixed(1)}px)`
}

function surfaceRunner(world, data) {
  const list = data.surfaces
    .map((s) => ({ ...s, el: $(s.sel), last: {} }))
    .filter((s) => s.el)
  list.forEach((s) => {
    s.inner = s.el.querySelector('.surface__scroll') || s.el
    s.flow = s.inner.querySelector(':scope > .surface__flow')
    s.el.classList.add('is-placed')
    if (s.book) {
      const sc = data.scenes[s.scene]
      s.bookApi = createBook(s.el, { mode: s.book.mode, src: sc.src, pages: sc.pages })
    }
  })
  const set = (s, key, value, fn) => {
    if (s.last[key] === value) return
    s.last[key] = value
    fn(value)
  }
  const hide = (s) =>
    set(s, 'o', 0, () => {
      s.el.style.opacity = '0'
      s.el.style.pointerEvents = 'none'
    })
  const show = (s, alpha) =>
    set(s, 'o', Math.round(alpha * 100) / 100, (v) => {
      s.el.style.opacity = String(v)
      s.el.style.pointerEvents = v > 0.6 ? 'auto' : 'none'
    })
  const size = (s, w, h) =>
    set(s, 'w', Math.round(w) + 'x' + Math.round(h), () => {
      s.el.style.width = Math.round(w) + 'px'
      s.el.style.height = Math.round(h) + 'px'
      s.el.style.setProperty('--u', (w / 100).toFixed(3) + 'px')
    })
  const read = (s, T) => {
    if (!s.read || !s.inner) return
    const p = clamp((T - s.read[0]) / (s.read[1] - s.read[0]), 0, 1)
    if (s.flow) {
      const max = Math.max(0, s.inner.scrollHeight - s.inner.clientHeight)
      set(s, 'y', Math.round(p * max * 2) / 2, (y) => (s.flow.style.transform = `translate3d(0, ${-y}px, 0)`))
    } else {
      const max = s.inner.scrollHeight - s.inner.clientHeight
      s.inner.scrollTop = Math.round(p * max)
    }
  }
  const window_ = (s, T) => (s.when ? smooth((T - s.when[0]) / 0.04) * smooth((s.when[1] - T) / 0.04) : 1)

  return {
    list,
    update(f) {
      for (const s of list) {
        // the last words sit inside the black hole, centred on it, as large as its opening
        if (s.void) {
          const alpha = f.void ? window_(s, f.T) * smooth((f.void.g - 0.6) / 0.4) : 0
          if (alpha < 0.002) {
            hide(s)
            continue
          }
          const d = Math.round(f.void.r * 2 * 0.8)
          size(s, d, d)
          set(s, 't', `translate(${Math.round(f.void.c[0] - d / 2)}px, ${Math.round(f.void.c[1] - d / 2)}px)`, (v) => (s.el.style.transform = v))
          show(s, alpha)
          read(s, f.T)
          continue
        }
        const sc = data.scenes[s.scene]
        let alpha = 0
        let cam = null
        if (f.a === s.scene) {
          cam = f.camAd
          if (f.b) alpha = 1 - smooth(f.t / 0.2)
          else alpha = 1
        } else if (f.b === s.scene) {
          // the close-up being entered (or left): its words come up as it resolves
          cam = f.camBd
          alpha = smooth((f.t - 0.6) / 0.35)
        }
        const ref = world.shotCam(s.scene, s.kref)
        // screen to screen: the words boot up inside the monitor we are flying into, clipped to its glass
        const booting = cam && f.b === s.scene && f.portal && f.portal.mode === 'glitch'
        if (booting) alpha = smooth((f.t - 0.44) / 0.14) * window_(s, f.T)
        else if (cam) {
          const k = cam.s / ref.s
          // in when the close-up arrives; out when the camera flies past it into a portal
          alpha *= smooth((k - 0.62) / 0.34) * (1 - smooth((k - 1.06) / 0.3)) * window_(s, f.T)
        }
        if (!cam || alpha < 0.002) {
          hide(s)
          set(s, 'clip', '', (v) => (s.el.style.clipPath = v))
          continue
        }
        const r = sc.surfaces[s.rect]
        const x = r[0] * sc.w
        const y = r[1] * sc.h
        size(s, r[2] * sc.w * ref.s, r[3] * sc.h * ref.s)
        const k = cam.s / ref.s
        const still = Math.abs(k - 1) < 0.003
        let [sx, sy] = apply(cam, x, y)
        let clip = ''
        if (booting) {
          // a few frames of jitter while the picture settles
          const g = smooth((f.t - 0.4) / 0.08) * (1 - smooth((f.t - 0.56) / 0.08))
          if (g > 0) sx += (Math.random() - 0.5) * 6 * g
          clip = clipToPortal(f, sx, sy, k, s.last)
        }
        set(s, 'clip', clip, (v) => (s.el.style.clipPath = v))
        const tr = still ? `translate(${Math.round(sx)}px, ${Math.round(sy)}px)` : `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px) scale(${k.toFixed(4)})`
        set(s, 't', tr, (v) => (s.el.style.transform = v))
        show(s, alpha)
        read(s, f.T)
        if (s.bookApi) s.bookApi.update(f.T, s.book.read)
      }
    },
  }
}

export function start(page) {
  const lenis = smoothScroll()
  progressLine()
  // phones spend their GPU on the scenes; the particle field runs on larger screens only
  const pcanvas = $('.particles')
  const small = window.matchMedia('(max-width: 899px)').matches
  const field = pcanvas && !(small && page !== 'astherion') ? startParticles(pcanvas) : null

  if (page === 'astherion') {
    if (field) field.progress = 0.75
    ScrollTrigger.refresh()
    return
  }

  const phone = window.matchMedia('(max-width: 899px)').matches
  const data = phone ? PHONE : DESKTOP
  const nameApi = createName($('.intro-name'))
  let world = null
  try {
    world = createWorld($('.scene-canvas'), data, { name: nameApi })
  } catch (e) {
    world = null
  }
  if (!world) {
    // no WebGL2: fall back to the still pages
    document.documentElement.setAttribute('data-motion', 'still')
    return
  }
  document.documentElement.classList.add('world-on')
  $('.scene-canvas').classList.add('is-on')

  const story = storyMap()
  const surfaces = surfaceRunner(world, data)
  const hero = $('.copy--hero')
  let shownT = story.T(window.scrollY)
  let lastHero = -1

  const refresh = () => {
    world.resize()
    nameApi.measure()
    story.measure()
  }
  ScrollTrigger.addEventListener('refresh', refresh)
  window.addEventListener('resize', () => requestAnimationFrame(refresh))

  // keyboard focus inside a surface brings the story to where that surface can be read
  surfaces.list.forEach((s) => {
    s.el.addEventListener('focusin', (e) => {
      if (document.documentElement.classList.contains('panel-open')) return
      const inner = s.inner
      inner.scrollTop = 0
      let T
      if (s.read) {
        const max = Math.max(1, (s.flow ? s.flow.offsetHeight : inner.scrollHeight) - inner.clientHeight)
        const top = s.flow ? e.target.getBoundingClientRect().top - s.flow.getBoundingClientRect().top : e.target.getBoundingClientRect().top - inner.getBoundingClientRect().top + inner.scrollTop
        T = s.read[0] + clamp((top - inner.clientHeight * 0.3) / max, 0, 1) * (s.read[1] - s.read[0])
      } else {
        const keys = data.timeline.filter((k) => k[1] === s.scene && k[2] !== 'wide')
        T = (keys[0][0] + keys[keys.length - 1][0]) / 2
      }
      lenis.scrollTo(story.Y(T), { immediate: true })
      shownT = T
    })
  })

  let failures = 0
  let lastTick = 0
  const frame = (now) => {
    const target = story.T(window.scrollY)
    // the camera follows the scroll with a short, frame-rate independent glide
    // (window.__snapStory lets the screenshot scripts skip it)
    const dt = Math.min(64, lastTick ? now - lastTick : 16)
    lastTick = now
    shownT += (target - shownT) * (window.__snapStory ? 1 : 1 - Math.exp(-dt / 85))
    if (Math.abs(target - shownT) < 1e-4) shownT = target
    const f = world.frameAt(shownT)
    world.draw(f, now)
    nameApi.update(f.camAd, f.b ? f.t : 0, f.a === 'intro')
    surfaces.update(f)
    const h = Math.round(smooth(shownT / 0.06) * 100) / 100
    if (h !== lastHero) {
      lastHero = h
      hero.style.opacity = String(1 - h)
      hero.style.transform = `translateY(${(-h * 24).toFixed(1)}px)`
      hero.style.pointerEvents = h > 0.5 ? 'none' : ''
      hero.style.visibility = h >= 1 ? 'hidden' : ''
    }
    document.documentElement.classList.toggle('past-hero', shownT > 0.06)
    if (field) field.progress = shownT / 6
  }
  // one bad frame never stops the loop; a world that keeps failing gives way to the still pages
  const tick = (now) => {
    try {
      frame(now)
      failures = 0
    } catch (err) {
      failures++
      if (failures === 1) console.warn('frame failed', err)
      if (failures > 30) {
        document.documentElement.classList.remove('world-on')
        document.documentElement.setAttribute('data-motion', 'still')
        return
      }
    }
    raf = requestAnimationFrame(tick)
  }
  let raf = requestAnimationFrame(tick)
  document.addEventListener('visibilitychange', () => {
    cancelAnimationFrame(raf)
    if (!document.hidden) raf = requestAnimationFrame(tick)
  })

  heroEntrance()
  altitudeReadout()
  document.fonts?.ready.then(() => ScrollTrigger.refresh())
  window.addEventListener('load', () => ScrollTrigger.refresh())
}

function heroEntrance() {
  if (window.scrollY > 4) return
  gsap.from('.intro-name', { opacity: 0, duration: 1.4, ease: 'power3.out' })
  gsap.from('.copy--hero > *', { opacity: 0, y: 12, duration: 1.0, ease: 'power3.out', stagger: 0.06, delay: 0.25 })
}
