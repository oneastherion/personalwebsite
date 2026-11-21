import { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { LazyMotion } from 'motion/react'
import * as m from 'motion/react-m'
import { presets } from '../motion/presets.js'

// Framer Motion powers the patch open: the panel springs out of the patch it belongs to.
// `m` is the 6 KB core. The animation features load after idle so they stay out of the critical path.
const loadFeatures = () =>
  new Promise((resolve) => {
    const go = () => import('../motion/features.js').then((mod) => resolve(mod.default))
    if (typeof window !== 'undefined' && 'requestIdleCallback' in window) window.requestIdleCallback(go, { timeout: 2500 })
    else setTimeout(go, 600)
  })

const Ctx = createContext(null)

export function PatchProvider({ children }) {
  const [open, setOpen] = useState(null)
  const lastTrigger = useRef(null)
  const openPatch = useCallback((id, el) => {
    lastTrigger.current = el
    setOpen(id)
  }, [])
  const close = useCallback(() => {
    setOpen(null)
    const el = lastTrigger.current
    if (el) setTimeout(() => el.focus(), 0)
  }, [])
  useEffect(() => {
    document.documentElement.classList.toggle('panel-open', open !== null)
    window.dispatchEvent(new CustomEvent('patch-panel', { detail: { open: open !== null } }))
  }, [open])
  return (
    <LazyMotion features={loadFeatures}>
      <Ctx.Provider value={{ open, openPatch, close }}>{children}</Ctx.Provider>
    </LazyMotion>
  )
}

const SHAPES = {
  shield: 'M60 6 L108 20 V62 C108 90 84 108 60 116 C36 108 12 90 12 62 V20 Z',
  octagon: 'M38 6 H82 L114 38 V82 L82 114 H38 L6 82 V38 Z',
  disc: 'M60 6 A54 54 0 1 1 59.99 6 Z',
  diamond: 'M60 4 L116 60 L60 116 L4 60 Z',
  pennant: 'M10 24 Q10 10 24 10 H96 Q110 10 110 24 V84 L60 112 L10 84 Z',
  pill: 'M34 30 H86 A30 30 0 0 1 86 90 H34 A30 30 0 0 1 34 30 Z',
}

function Emblem({ type }) {
  const p = { fill: 'none', stroke: 'var(--gold)', strokeWidth: 5, strokeLinecap: 'round', strokeLinejoin: 'round' }
  switch (type) {
    case 'pressure':
      return <path {...p} d="M24 72 H38 L44 44 Q49 36 54 52 L60 80 L65 62 Q70 58 74 72 H96" />
    case 'sensor':
      return (
        <g {...p}>
          <circle cx="60" cy="48" r="15" />
          <rect x="51" y="68" width="18" height="30" rx="3" />
          <circle cx="60" cy="48" r="4" fill="var(--gold)" />
        </g>
      )
    case 'orbit':
      return (
        <g {...p}>
          <ellipse cx="60" cy="60" rx="36" ry="12" transform="rotate(-22 60 60)" />
          <circle cx="60" cy="60" r="9" fill="var(--gold)" />
          <circle cx="90" cy="46" r="3" fill="var(--gold)" />
        </g>
      )
    case 'band':
      return (
        <g {...p}>
          <path d="M22 60 H98" strokeWidth="1.5" />
          <path d="M22 46 H98 M22 74 H98" strokeWidth="1.5" strokeDasharray="4 4" />
          <path d="M22 94 C36 28 50 36 58 58 C64 72 74 56 82 60 C88 62 92 60 98 60" />
        </g>
      )
    case 'lobes':
      return (
        <g {...p}>
          <path d="M56 38 C40 38 28 58 30 84 C31 94 44 94 50 86 C54 78 56 62 56 38 Z" />
          <path d="M64 38 C80 38 92 58 90 84 C89 94 76 94 70 86 C66 78 64 62 64 38 Z" />
          <path d="M60 24 V52" />
        </g>
      )
    case 'wave':
      return <path {...p} d="M18 60 q8 -28 16 0 t16 0 t16 0 t16 0 t16 0" />
    default:
      return null
  }
}

function Badge({ shape, emblem }) {
  const d = SHAPES[shape]
  return (
    <svg className="badge" viewBox="0 0 120 120" aria-hidden="true" focusable="false">
      <path d={d} fill="var(--surf)" stroke="var(--ink)" strokeOpacity="0.55" strokeWidth="2" />
      <path
        d={d}
        transform="translate(60 60) scale(0.84) translate(-60 -60)"
        fill="none"
        stroke="var(--accent)"
        strokeWidth="1.5"
        strokeDasharray="5 4"
        opacity="0.75"
      />
      <Emblem type={emblem} />
    </svg>
  )
}

// On the lab monitor every card is a channel, the way a bedside monitor shows its vitals: its own colour, a
// short code and a live trace drawn in the shape of the work behind it.
export const CHANNELS = {
  utsw: { code: 'HEMO', color: '#ff5f6d', trace: 'pressure' },
  abbott: { code: 'GLU', color: '#48d6ff', trace: 'trend' },
  thermal: { code: 'TEMP', color: '#ffc04d', trace: 'hold' },
  cnn: { code: 'VOL', color: '#f2f5ff', trace: 'breath' },
  wavy: { code: 'AUDIO', color: '#c79bff', trace: 'audio' },
  astherion: { code: 'SUIT', color: '#ffcf7a', trace: 'pulse' },
}

// one period of each trace over x 0..100, y 0..40 (0 is the top), repeated twice so it can scroll seamlessly
const PERIOD = {
  pressure: (o) => `M${o} 31 L${o + 12} 31 C${o + 16} 31 ${o + 17} 7 ${o + 23} 7 C${o + 28} 7 ${o + 30} 19 ${o + 33} 21 C${o + 35} 22 ${o + 36} 17 ${o + 38} 18 C${o + 46} 22 ${o + 70} 30 ${o + 100} 31`,
  trend: (o) => `M${o} 26 C${o + 18} 26 ${o + 22} 14 ${o + 38} 14 S${o + 58} 22 ${o + 70} 20 S${o + 88} 26 ${o + 100} 26`,
  hold: (o) => `M${o} 20 C${o + 8} 18 ${o + 12} 22 ${o + 20} 20 S${o + 32} 19 ${o + 40} 21 S${o + 52} 19 ${o + 60} 20 S${o + 72} 22 ${o + 80} 19 S${o + 92} 21 ${o + 100} 20`,
  breath: (o) => `M${o} 32 C${o + 10} 32 ${o + 18} 8 ${o + 30} 8 C${o + 44} 8 ${o + 56} 30 ${o + 74} 32 L${o + 100} 32`,
  audio: (o) => {
    const amp = [2, 6, 3, 11, 5, 14, 7, 3, 9, 16, 6, 12, 4, 8, 2, 5, 10, 3, 7, 2]
    let d = `M${o} 20`
    amp.forEach((a, i) => (d += ` L${o + i * 5 + 2.5} ${20 - a} L${o + i * 5 + 5} ${20 + a * 0.8}`))
    return d
  },
  pulse: (o) => `M${o} 24 L${o + 40} 24 L${o + 44} 24 L${o + 47} 10 L${o + 50} 32 L${o + 53} 20 L${o + 56} 24 L${o + 100} 24`,
}

export function Trace({ kind, className = '' }) {
  const d = PERIOD[kind] ? PERIOD[kind](0) + ' ' + PERIOD[kind](100).replace(/^M/, 'L') : ''
  return (
    <svg className={`trace ${className}`} viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      {kind === 'hold' && <path className="trace__set" d="M0 20 H100" />}
      <g className="trace__run">
        <path className="trace__glow" d={d} />
        <path className="trace__line" d={d} />
      </g>
    </svg>
  )
}

function motionIsOn() {
  return typeof document !== 'undefined' && document.documentElement.getAttribute('data-motion') === 'on'
}

const isPhone = () => typeof window !== 'undefined' && window.matchMedia('(max-width: 899px)').matches

export function Patch({ patch, preset = 'ascent', className = '', theme = 'glass' }) {
  const { open, openPatch, close } = useContext(Ctx)
  const btn = useRef(null)
  const panel = useRef(null)
  const isOpen = open === patch.id
  const [animate, setAnimate] = useState(false)
  const [phone, setPhone] = useState(false)
  const spring = { type: 'spring', stiffness: 260, damping: 32, mass: 0.9 }

  const onOpen = () => {
    setAnimate(motionIsOn())
    setPhone(isPhone())
    openPatch(patch.id, btn.current)
  }

  // the card's light follows the pointer
  const onMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect()
    e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`)
    e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`)
  }

  useEffect(() => {
    if (!isOpen) return
    const el = panel.current
    const focusables = () => el.querySelectorAll('a[href], button:not([disabled])')
    focusables()[0]?.focus()
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        close()
      } else if (e.key === 'Tab') {
        const f = focusables()
        if (!f.length) return
        const first = f[0]
        const last = f[f.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [isOpen, close])

  const from = phone ? { y: '100%' } : { x: '100%' }
  const ch = CHANNELS[patch.id] || CHANNELS.astherion
  const tone = theme === 'glass' ? undefined : { '--ch': ch.color }
  // Closed, the sheet sits in the page right after its card (and shows inline without JavaScript). Open, it is
  // moved to the end of <body>, outside the scene's moving, clipped surfaces, so it always covers the screen
  // and its close button and scrim always receive taps.
  const sheet = (
    <div className="panel-wrap" id={`panel-${patch.id}`} hidden={!isOpen} data-open={isOpen}>
      <div className="panel-scrim" onClick={close} aria-hidden="true" />
      <m.div
        key={String(isOpen)}
        ref={panel}
        className={`sheet sheet--${theme}`}
        style={tone}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`h-${patch.id}`}
        initial={isOpen && animate ? from : false}
        animate={{ x: 0, y: 0 }}
        transition={animate ? spring : { duration: 0 }}
      >
        <PanelBody patch={patch} onClose={close} theme={theme} ch={ch} />
      </m.div>
    </div>
  )
  return (
    <div className={`patch-slot ${className}`} data-patch={patch.id}>
      <button
        ref={btn}
        type="button"
        className={`card card--${theme}`}
        style={tone}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-controls={`panel-${patch.id}`}
        onClick={onOpen}
        onPointerMove={onMove}
      >
        <span className="card__top">
          {theme === 'monitor' ? (
            <span className="card__ch" aria-hidden="true">
              {ch.code}
            </span>
          ) : (
            <Icon emblem={patch.emblem} />
          )}
          <span className="card__open" aria-hidden="true" />
        </span>
        {theme !== 'glass' && <Trace kind={ch.trace} />}
        <span className="card__stat">{patch.stat}</span>
        <span className="card__name">{patch.name}</span>
        <span className="card__kicker">{patch.kicker}</span>
      </button>

      {isOpen ? createPortal(sheet, document.body) : sheet}
    </div>
  )
}

function Icon({ emblem }) {
  return (
    <svg className="card__icon" viewBox="0 0 120 120" aria-hidden="true" focusable="false">
      <Emblem type={emblem} />
    </svg>
  )
}

function PanelBody({ patch, onClose, theme, ch }) {
  return (
    <>
      <div className="sheet__bar">
        <span className="sheet__grip" aria-hidden="true" />
        {theme === 'monitor' ? (
          <span className="card__ch sheet__ch" aria-hidden="true">
            {ch.code}
          </span>
        ) : (
          <Icon emblem={patch.emblem} />
        )}
        <button type="button" className="sheet__close" onClick={onClose}>
          <span className="vh">Close</span>
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M6 6 L18 18 M18 6 L6 18" />
          </svg>
        </button>
      </div>
      {theme !== 'glass' && <Trace kind={ch.trace} className="trace--big" />}
      <p className="sheet__stat">{patch.stat}</p>
      <h3 id={`h-${patch.id}`} className="sheet__title">
        {patch.name}
      </h3>
      <p className="sheet__kicker">{patch.kicker}</p>
      <ul className="sheet__facts">
        {patch.facts.map((f) => (
          <li key={f}>{f}</li>
        ))}
      </ul>
      {patch.link && (
        <a className="btn btn--solid sheet__link" href={patch.link.href}>
          {patch.link.label}
        </a>
      )}
    </>
  )
}
