// The world's scenes, shots and timeline. All coordinates are fractions of the scene image.
//   shots:    close-ups the camera can hold on, as rects [x, y, w, h]
//   surfaces: where a chapter's words sit in the scene (inside a shot), as rects
//   portals:  how the camera leaves this scene for the next one
//     circle { c, r } (r as a fraction of width) | rect { rect, radius } | counter (the A in the name)
//     mode: veil (fills the opening, mist only at its edges), light (fly through the sun), display (a screen
//     powers on), enhance (resolve into a matching close-up; align pins the close-up's own circle to c, r),
//     glare (a burst out of the pupil). A scene inside another (the book) is left by playing its portal back.
//   void:     the black hole that grows to frame the last words: centre, shadow radius, [T start, T full]
//   video:    a looping clip of the same frame for the wide shot (its first and last frames are the still)
//   fx:       ambient life
//     lights  [x, y, radius, strength, rgb, kind] kind 0 breathe, 1 torch flicker, 2 screen
//     waves   [x, y, w, h, ampX, ampY, frequency, speed] cloth and flags
//     mist    [y0, y1, density, speed] + mistCol
//     twinkle [rects] + twinkleP [luminance threshold, strength]
//     swirl   [cx, cy, radius, strength]

const GOLD = [1, 0.82, 0.5]
const FLAME = [1, 0.58, 0.22]
const EMBER = [1, 0.42, 0.1]
const LAMP = [1, 0.78, 0.45]
const COOL = [0.85, 0.93, 1]
const CYAN = [0.4, 0.8, 1]

const intro = {
  intro: true,
  portals: { chronicle: { shape: 'counter', mode: 'veil', rim: [1, 0.92, 0.76] } },
}

// The scientist's eye, close up. Each is a sharp re-creation of the exact square around the eye in its own
// still (desktop and phone faces differ), so zooming in lands on the same eye; a galaxy fills the pupil.
const eyeScene = (src, pupil, glint) => ({
  src,
  w: 2048,
  h: 2048,
  focus: [0.5, 0.5],
  portals: { astherion: { shape: 'circle', c: pupil.c, r: pupil.r, mode: 'glare' } },
  fx: {
    lights: [[glint[0], glint[1], 0.012, 0.5, [1, 0.88, 0.6], 0]],
    swirl: [pupil.c[0], pupil.c[1], pupil.r * 0.95, 0.35],
    twinkle: [[pupil.c[0] - pupil.r, pupil.c[1] - pupil.r, pupil.r * 2, pupil.r * 2]],
    twinkleP: [0.25, 0.9],
  },
})
const eye = eyeScene('scenes/eye.webp', { c: [0.503, 0.497], r: 0.021 }, [0.462, 0.48])
const eyePhone = eyeScene('scenes/eye-phone.webp', { c: [0.505, 0.487], r: 0.026 }, [0.462, 0.476])

// the scholar's book, straight on: flat pages for The Codex to be printed on and turned
const PAGE_L = [0.17, 0.105, 0.327, 0.755]
const PAGE_R = [0.501, 0.105, 0.327, 0.755]
const book = {
  src: 'scenes/book.webp',
  w: 2048,
  h: 1152,
  focus: [0.5, 0.48],
  shots: { spread: [0.135, 0.075, 0.73, 0.83], pageR: [0.49, 0.088, 0.35, 0.79] },
  surfaces: { spread: [PAGE_L[0], PAGE_L[1], PAGE_R[0] + PAGE_R[2] - PAGE_L[0], PAGE_L[3]], pageR: PAGE_R },
  pages: { leftSrc: 'scenes/book-leaf-l.webp', rightSrc: 'scenes/book-leaf-r.webp', hands: 'scenes/book-hands.webp' },
  portals: {},
  fx: {
    lights: [
      [0.04, 0.22, 0.05, 0.35, LAMP, 0],
      [0.07, 0.02, 0.03, 0.35, LAMP, 1],
      [0.83, 0.03, 0.03, 0.4, LAMP, 1],
      [0.5, 0.48, 0.3, 0.07, [1, 0.92, 0.7], 0],
    ],
  },
}

// phones: the right-hand page straight on, filling a tall screen
const PAGE_P = [0.06, 0.12, 0.855, 0.755]
const bookPhone = {
  src: 'scenes/book-phone.webp',
  w: 1152,
  h: 2048,
  focus: [0.485, 0.5],
  shots: {},
  surfaces: { page: PAGE_P },
  pages: { leftSrc: 'scenes/book-phone-leaf.webp', rightSrc: 'scenes/book-phone-leaf.webp', hands: 'scenes/book-phone-hands.webp' },
  portals: {},
  fx: {
    lights: [
      [0.06, 0.02, 0.05, 0.35, LAMP, 1],
      [0.88, 0.05, 0.06, 0.35, LAMP, 0],
      [0.5, 0.5, 0.45, 0.06, [1, 0.92, 0.7], 0],
    ],
  },
}

const DESKTOP_SCENES = {
  intro,
  chronicle: {
    src: 'scenes/chronicle.webp',
    video: 'scenes/chronicle.mp4',
    w: 2048,
    h: 1152,
    focus: [0.5, 0.45],
    shots: { scroll: [0.138, 0.205, 0.17, 0.64] },
    surfaces: { scroll: [0.153, 0.262, 0.14, 0.53] },
    portals: { arsenal: { shape: 'circle', c: [0.5, 0.128], r: 0.061, mode: 'light' } },
    fx: {
      lights: [
        [0.5, 0.128, 0.1, 0.22, GOLD, 0],
        [0.5, 0.326, 0.02, 0.9, EMBER, 0],
        [0.013, 0.573, 0.03, 0.55, FLAME, 1],
        [0.894, 0.593, 0.028, 0.55, FLAME, 1],
        [0.986, 0.573, 0.028, 0.5, FLAME, 1],
        [0.811, 0.78, 0.022, 0.45, FLAME, 1],
        [0.33, 0.655, 0.02, 0.4, FLAME, 1],
      ],
      waves: [
        [0.7, 0.22, 0.145, 0.15, 0.0035, 0.004, 6, 2.2],
        [0.905, 0.05, 0.09, 0.56, 0.003, 0.002, 4, 1.6],
        [0.012, 0.05, 0.05, 0.56, 0.003, 0.002, 4, 1.7],
        [0.305, 0.25, 0.062, 0.31, 0.0025, 0.002, 4, 1.4],
      ],
      mist: [0.84, 1.0, 0.4, 0.018],
      mistCol: [0.5, 0.3, 0.14],
      twinkle: [[0.0, 0.0, 0.42, 0.2], [0.58, 0.0, 0.42, 0.2]],
      twinkleP: [0.55, 0.7],
    },
  },
  arsenal: {
    src: 'scenes/arsenal.webp',
    video: 'scenes/arsenal.mp4',
    w: 2048,
    h: 1152,
    focus: [0.5, 0.52],
    // nothing but paper: the camera goes this deep into the held book before the close-up takes over
    shots: { paper: [0.515, 0.554, 0.09, 0.092] },
    portals: {
      book: { shape: 'circle', c: [0.498, 0.605], r: 0.135, mode: 'swap', align: { c: [0.4985, 0.48], r: 0.3635 } },
      // the monitor behind the scholar glitches and becomes the lab's own monitor, screen on screen
      campaigns: { shape: 'rect', rect: [0.163, 0.465, 0.0895, 0.155], radius: 0.002, mode: 'glitch', alignRect: [0.133, 0.097, 0.298, 0.338] },
    },
    fx: {
      lights: [
        [0.223, 0.39, 0.05, 0.3, LAMP, 0],
        [0.127, 0.139, 0.03, 0.4, LAMP, 1],
        [0.771, 0.208, 0.03, 0.4, LAMP, 1],
        [0.63, 0.278, 0.025, 0.35, LAMP, 1],
        [0.898, 0.078, 0.03, 0.35, LAMP, 1],
        [0.5, 0.62, 0.12, 0.16, [1, 0.92, 0.7], 0],
        [0.09, 0.53, 0.06, 0.14, [0.9, 0.75, 0.45], 2],
        [0.213, 0.545, 0.05, 0.14, [0.9, 0.75, 0.45], 2],
      ],
      mist: [0.0, 0.62, 0.14, 0.01],
      mistCol: [0.32, 0.22, 0.1],
      twinkle: [[0.3, 0.0, 0.13, 0.45]],
      twinkleP: [0.5, 0.6],
    },
  },
  campaigns: {
    src: 'scenes/campaigns.webp',
    video: 'scenes/campaigns.mp4',
    w: 2048,
    h: 1152,
    focus: [0.5, 0.4],
    shots: { screen: [0.124, 0.08, 0.316, 0.372], glass: { cover: [0.133, 0.097, 0.298, 0.338] } },
    surfaces: { screen: [0.133, 0.097, 0.298, 0.338] },
    portals: { eye: { shape: 'circle', c: [0.61279, 0.215275], r: 0.0390625, mode: 'enhance', align: { c: [0.5, 0.5], r: 0.5 } } },
    fx: {
      lights: [
        [0.92, 0.15, 0.05, 0.22, COOL, 0],
        [0.715, 0.155, 0.04, 0.18, COOL, 0],
        [0.865, 0.31, 0.025, 0.3, CYAN, 2],
        [0.87, 0.42, 0.025, 0.25, CYAN, 2],
        [0.03, 0.08, 0.04, 0.22, [0.3, 0.6, 1], 0],
        [0.28, 0.27, 0.16, 0.07, [0.3, 0.5, 1], 2],
      ],
    },
  },
  eye,
  book,
  astherion: {
    src: 'scenes/astherion.webp',
    video: 'scenes/astherion.mp4',
    w: 2048,
    h: 1152,
    focus: [0.5, 0.42],
    shots: { visor: [0.418, 0.168, 0.154, 0.214], hole: [0.735, 0.05, 0.18, 0.24], core: [0.775, 0.105, 0.1, 0.13] },
    surfaces: { hud: [0.428, 0.18, 0.137, 0.178] },
    void: { c: [0.825, 0.17], r: 0.04, grow: [5.12, 5.34] },
    portals: {},
    fx: {
      lights: [
        [0.831, 0.167, 0.08, 0.22, GOLD, 0],
        [0.47, 0.24, 0.03, 0.18, [1, 0.85, 0.6], 0],
      ],
      swirl: [0.831, 0.167, 0.075, 0.22],
      twinkle: [[0, 0, 0.36, 0.75], [0.64, 0, 0.36, 0.75]],
      twinkleP: [0.45, 0.9],
    },
  },
}

const PHONE_SCENES = {
  intro,
  chronicle: {
    src: 'scenes/chronicle-phone.webp',
    video: 'scenes/chronicle-phone.mp4',
    w: 1152,
    h: 2048,
    focus: [0.5, 0.45],
    shots: { scroll: [0.14, 0.325, 0.348, 0.425] },
    surfaces: { scroll: [0.17, 0.362, 0.288, 0.358] },
    portals: { arsenal: { shape: 'circle', c: [0.5, 0.161], r: 0.115, mode: 'light' } },
    fx: {
      lights: [
        [0.5, 0.161, 0.17, 0.22, GOLD, 0],
        [0.682, 0.394, 0.03, 0.9, EMBER, 0],
        [0.028, 0.489, 0.05, 0.55, FLAME, 1],
        [0.949, 0.506, 0.05, 0.55, FLAME, 1],
      ],
      waves: [
        [0.05, 0.07, 0.26, 0.18, 0.006, 0.003, 5, 2],
        [0.77, 0.23, 0.22, 0.11, 0.006, 0.003, 5, 2.2],
        [0.86, 0.05, 0.14, 0.08, 0.005, 0.003, 5, 2.1],
      ],
      mist: [0.86, 1.0, 0.35, 0.018],
      mistCol: [0.5, 0.3, 0.14],
      twinkle: [[0.0, 0.0, 0.32, 0.12], [0.68, 0.0, 0.32, 0.12]],
      twinkleP: [0.55, 0.7],
    },
  },
  arsenal: {
    src: 'scenes/arsenal-phone.webp',
    video: 'scenes/arsenal-phone.mp4',
    w: 1152,
    h: 2048,
    focus: [0.5, 0.5],
    shots: { paper: [0.575, 0.513, 0.08, 0.085] },
    portals: {
      // the right-hand page of the held book lands on the right-hand page of the close-up
      book: { shape: 'circle', c: [0.615, 0.555], r: 0.11, mode: 'swap', align: { c: [0.4875, 0.4975], r: 0.4275 } },
      // the scholar's gown hangs in front of the lower right of this monitor, so only the visible part opens
      campaigns: {
        shape: 'rect',
        rect: [0.135, 0.443, 0.108, 0.063],
        poly: [[0.135, 0.443], [0.243, 0.443], [0.243, 0.453], [0.226, 0.468], [0.211, 0.484], [0.199, 0.499], [0.194, 0.506], [0.135, 0.506]],
        mode: 'glitch',
        alignRect: [0.258, 0.045, 0.486, 0.334],
        // dive into the part of the glass the gown leaves clear
        dive: [0.135, 0.443, 0.058, 0.063],
      },
    },
    fx: {
      lights: [
        [0.19, 0.405, 0.06, 0.3, LAMP, 0],
        [0.5, 0.56, 0.25, 0.16, [1, 0.92, 0.7], 0],
        [0.06, 0.47, 0.06, 0.14, [0.9, 0.75, 0.45], 2],
        [0.19, 0.476, 0.06, 0.14, [0.9, 0.75, 0.45], 2],
      ],
      mist: [0.0, 0.5, 0.12, 0.01],
      mistCol: [0.32, 0.22, 0.1],
    },
  },
  campaigns: {
    src: 'scenes/campaigns-phone.webp',
    video: 'scenes/campaigns-phone.mp4',
    w: 1152,
    h: 2048,
    focus: [0.5, 0.45],
    shots: { screen: [0.244, 0.036, 0.514, 0.352], glass: { cover: [0.258, 0.045, 0.486, 0.334] } },
    surfaces: { screen: [0.258, 0.045, 0.486, 0.334] },
    portals: { eye: { shape: 'circle', c: [0.592015, 0.574705], r: 0.112847, mode: 'enhance', align: { c: [0.5, 0.5], r: 0.5 } } },
    fx: {
      lights: [
        [0.1, 0.03, 0.08, 0.22, COOL, 0],
        [0.9, 0.04, 0.08, 0.22, COOL, 0],
        [0.86, 0.45, 0.04, 0.3, CYAN, 2],
        [0.86, 0.51, 0.04, 0.25, CYAN, 2],
        [0.05, 0.25, 0.06, 0.2, [0.3, 0.6, 1], 0],
      ],
    },
  },
  eye: eyePhone,
  book: bookPhone,
  astherion: {
    src: 'scenes/astherion-phone.webp',
    video: 'scenes/astherion-phone.mp4',
    w: 1152,
    h: 2048,
    focus: [0.5, 0.42],
    shots: { visor: [0.335, 0.295, 0.345, 0.125], hole: [0.373, 0.02, 0.32, 0.34], core: [0.41, 0.0405, 0.246, 0.2615] },
    surfaces: { hud: [0.355, 0.305, 0.305, 0.105] },
    void: { c: [0.533, 0.109], r: 0.05, grow: [5.12, 5.34] },
    portals: {},
    fx: {
      lights: [[0.533, 0.109, 0.1, 0.22, GOLD, 0]],
      swirl: [0.533, 0.109, 0.09, 0.22],
      twinkle: [[0, 0, 0.3, 0.45], [0.7, 0, 0.3, 0.45]],
      twinkleP: [0.45, 0.9],
    },
  },
}

// Story position T: section i of the page runs from T = i to T = i + 1
// (0 top, 1 chronicle, 2 arsenal, 3 campaigns, 4 astherion, 5 frontier).
const timeline = (bookShot) => [
  [0.0, 'intro', 'wide'],
  [0.07, 'intro', 'wide'],
  [1.0, 'chronicle', 'wide'],
  [1.05, 'chronicle', 'wide'],
  [1.16, 'chronicle', 'scroll'],
  [1.76, 'chronicle', 'scroll'],
  [1.84, 'chronicle', 'wide'],
  [2.0, 'arsenal', 'wide'],
  [2.04, 'arsenal', 'wide'],
  // into the held book until there is nothing but paper, then the straight-on close-up pulls back from it
  [2.14, 'arsenal', 'paper'],
  [2.22, 'book', bookShot],
  [2.66, 'book', bookShot],
  [2.74, 'arsenal', 'paper'],
  [2.83, 'arsenal', 'wide'],
  [2.86, 'arsenal', 'wide'],
  // the monitor behind the scholar glitches into the lab's own monitor, edge to edge; the camera dives into
  // the glass, then pulls back out of the lab's monitor as the case log boots up on it
  [2.97, 'campaigns', 'glass'],
  [3.06, 'campaigns', 'screen'],
  [3.62, 'campaigns', 'screen'],
  [3.74, 'campaigns', 'wide'],
  [3.8, 'campaigns', 'wide'],
  [4.0, 'eye', 'wide'],
  [4.05, 'eye', 'wide'],
  [4.3, 'astherion', 'wide'],
  [4.36, 'astherion', 'wide'],
  [4.48, 'astherion', 'visor'],
  [5.0, 'astherion', 'visor'],
  [5.2, 'astherion', 'hole'],
  [6.0, 'astherion', 'core'],
]

const surfaces = (bookShot, bookRect) => [
  { sel: '#chronicle .surface', scene: 'chronicle', rect: 'scroll', kref: 'scroll', read: [1.18, 1.74] },
  { sel: '#arsenal .surface', scene: 'book', rect: bookRect, kref: bookShot, book: { mode: bookShot === 'spread' ? 'spread' : 'single', read: [2.23, 2.65] } },
  { sel: '#campaigns .surface', scene: 'campaigns', rect: 'screen', kref: 'screen', read: [3.08, 3.58], boot: true },
  { sel: '#astherion .surface', scene: 'astherion', rect: 'hud', kref: 'visor', read: [4.5, 4.95], when: [-1, 4.99] },
  { sel: '#frontier .surface', scene: 'astherion', void: true, read: [5.34, 5.85], when: [5.22, 99] },
]

export const DESKTOP = { scenes: DESKTOP_SCENES, timeline: timeline('spread'), surfaces: surfaces('spread', 'spread') }
export const PHONE = { scenes: PHONE_SCENES, timeline: timeline('cover'), surfaces: surfaces('cover', 'page') }
