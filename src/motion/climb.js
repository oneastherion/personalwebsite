// The climb: every scroll-linked effect on the page. Loaded after hydration, never in the way of content.
// Layers: a WebGL particle field (embers -> dust -> streaks -> stars), the zoom-through scene canvas
// (each still opens into the next through a portal), and giant section words.
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { presets } from './presets.js'
import { altitudeReadout } from './altitude.js'
import { startScenes } from './scenes.js'
import { SCENES, SCENES_PHONE } from './sceneData.js'
import { startParticles } from './particles.js'

gsap.registerPlugin(ScrollTrigger)

const $ = (s, r = document) => r.querySelector(s)
const $$ = (s, r = document) => [...r.querySelectorAll(s)]

// Story order: each chapter gets a sky and a giant word. Scene k zooms into scene k+1 as chapter k+1 arrives.
const STOPS = [
  { id: 'top', sky: 'forge', giant: null },
  { id: 'chronicle', sky: 'forge', giant: 'chronicle' },
  { id: 'arsenal', sky: 'dawn', giant: 'arsenal' },
  { id: 'campaigns', sky: 'atmosphere', giant: 'campaigns' },
  { id: 'astherion', sky: 'orbit', giant: 'astherion' },
  { id: 'frontier', sky: 'deep', giant: 'frontier' },
]

function smoothScroll() {
  const lenis = new Lenis({ duration: 1.1, anchors: true, syncTouch: false })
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

// One number for "how far up are we": 0 at the top, 5 at deep space. Everything reads it.
function storyClock(onChange) {
  const story = { value: 0 }
  STOPS.forEach((stop, i) => {
    if (i === 0) return
    ScrollTrigger.create({
      trigger: `#${stop.id}`,
      start: 'top 85%',
      end: 'top 15%',
      onUpdate: (s) => {
        story.value = i - 1 + s.progress
        onChange(story.value)
      },
      onLeaveBack: () => {
        story.value = i - 1
        onChange(story.value)
      },
    })
  })
  return story
}

function skyLayers(story) {
  const layers = Object.fromEntries($$('.sky__layer').map((el) => [el.dataset.sky, el]))
  const order = ['forge', 'dawn', 'atmosphere', 'orbit', 'deep']
  const set = order.map((k) => gsap.quickSetter(layers[k], 'opacity'))
  return (v) => {
    // v: 0..5 story clock. Chapter i (1..5) is fully lit at v = i.
    const s = Math.max(0, v - 1)
    order.forEach((_, k) => {
      if (k === 0) return
      set[k](Math.min(1, Math.max(0, s - (k - 1))))
    })
  }
}

function giantType() {
  const words = $$('.giant__word')
  let active = null
  gsap.set(words, { autoAlpha: 0, yPercent: 0 })
  const show = (id, dir) => {
    if (id === active) return
    const p = presets.ascent
    if (active) gsap.to($('[data-giant="' + active + '"]'), { yPercent: dir > 0 ? -35 : 35, autoAlpha: 0, duration: p.duration * 0.6, ease: 'power2.in', overwrite: true })
    if (id) gsap.fromTo($('[data-giant="' + id + '"]'), { yPercent: dir > 0 ? 35 : -35, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: p.duration, delay: p.duration * 0.35, ease: 'power3.out', overwrite: true })
    active = id
  }
  STOPS.forEach((stop, i) => {
    if (i === 0) return
    ScrollTrigger.create({
      trigger: '#' + stop.id,
      start: 'top 35%',
      onEnter: () => show(stop.giant, 1),
      onLeaveBack: () => show(STOPS[i - 1].giant, -1),
    })
  })
}

function drift() {
  const o = presets.orbit
  $$('.drift > .patch').forEach((el, i) => {
    const t = gsap.to(el, { y: i % 2 ? 8 : -8, x: i % 2 ? -4 : 4, rotate: i % 2 ? -2 : 2, duration: o.loop[0] / 2 + i, ease: o.ease, yoyo: true, repeat: -1, paused: true })
    ScrollTrigger.create({ trigger: '#campaigns', start: 'top bottom', end: 'bottom bottom', onToggle: (s) => t.paused(!s.isActive) })
  })
}

async function splitDeep() {
  const h = $('#frontier [data-split]')
  if (!h) return
  const { SplitText } = await import('gsap/SplitText')
  gsap.registerPlugin(SplitText)
  const split = new SplitText(h, { type: 'chars' })
  split.chars.forEach((c) => (c.style.display = 'inline-block'))
  const d = presets.drift
  gsap.fromTo(
    split.chars,
    { x: () => gsap.utils.random(-d.distance[0], d.distance[0]), y: () => gsap.utils.random(-60, 60), rotate: () => gsap.utils.random(-18, 18) },
    { x: 0, y: 0, rotate: 0, ease: 'power2.out', stagger: 0.02, scrollTrigger: { trigger: '#frontier', start: 'top 80%', end: 'top 25%', scrub: d.scrub } },
  )
}

function heroEntrance() {
  if (window.scrollY > 4) return
  gsap.from('.intro-name span', { opacity: 0, letterSpacing: '0.12em', duration: 1.4, ease: 'power3.out', stagger: 0.12 })
}

export function start(page) {
  smoothScroll()
  progressLine()
  const pcanvas = $('.particles')
  const field = pcanvas ? startParticles(pcanvas) : null

  if (page === 'astherion') {
    if (field) field.progress = 0.75
    ScrollTrigger.refresh()
    return
  }

  const sky = skyLayers()
  const phone = window.matchMedia('(max-width: 899px)').matches
  const world = startScenes($('.scene-canvas'), phone ? SCENES_PHONE : SCENES)
  const nameFade = gsap.quickSetter('.intro-name', 'opacity')
  const nameScale = gsap.quickSetter('.intro-name', 'scale')
  storyClock((v) => {
    sky(v)
    world.clock = v
    document.documentElement.classList.toggle('past-hero', v > 0.6)
    nameFade(Math.max(0, 1 - v * 2.5))
    nameScale(1 + v * 0.6)
    if (field) field.progress = v / 5
  })
  giantType()
  drift()
  splitDeep()
  heroEntrance()
  altitudeReadout()
  document.fonts?.ready.then(() => ScrollTrigger.refresh())
  window.addEventListener('load', () => ScrollTrigger.refresh())
}
