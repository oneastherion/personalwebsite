// The world's scenes, shots and timeline. All coordinates are fractions of the scene image.
//   shots:    close-ups the camera can hold on, as rects [x, y, w, h]
//   surfaces: where a chapter's words sit in the scene (inside a shot), as rects
//   portals:  how the camera leaves this scene for the next one
//     circle { c, r } (r as a fraction of width) | rect { rect, radius } | counter (the A in the name)
//     mode: fog (a fogged mirror that clears), enhance (resolve into a matching close-up), glare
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
  portals: { chronicle: { shape: 'counter', mode: 'fog', rim: [1, 0.92, 0.76] } },
}

const eye = {
  src: 'scenes/eye.webp',
  w: 2048,
  h: 2048,
  focus: [0.5, 0.5],
  portals: { astherion: { shape: 'circle', c: [0.5, 0.495], r: 0.068, mode: 'glare' } },
  fx: {
    lights: [[0.4, 0.43, 0.025, 0.55, [1, 0.88, 0.6], 0]],
    swirl: [0.5, 0.495, 0.066, 0.35],
    twinkle: [[0.43, 0.425, 0.14, 0.14]],
    twinkleP: [0.25, 0.9],
  },
}

const DESKTOP_SCENES = {
  intro,
  chronicle: {
    src: 'scenes/chronicle.webp',
    w: 2048,
    h: 1152,
    focus: [0.5, 0.45],
    shots: { scroll: [0.138, 0.205, 0.17, 0.64] },
    surfaces: { scroll: [0.153, 0.262, 0.14, 0.53] },
    portals: { arsenal: { shape: 'circle', c: [0.5, 0.128], r: 0.061, mode: 'fog', rim: [1, 0.78, 0.42] } },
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
    w: 2048,
    h: 1152,
    focus: [0.5, 0.52],
    shots: { book: [0.372, 0.495, 0.256, 0.235] },
    surfaces: { book: [0.386, 0.532, 0.228, 0.178] },
    portals: { campaigns: { shape: 'rect', rect: [0.166, 0.47, 0.094, 0.15], radius: 0.002, mode: 'fog', rim: [0.55, 0.82, 1] } },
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
    w: 2048,
    h: 1152,
    focus: [0.5, 0.4],
    shots: { screen: [0.124, 0.08, 0.316, 0.372] },
    surfaces: { screen: [0.133, 0.097, 0.298, 0.338] },
    portals: { eye: { shape: 'circle', c: [0.6125, 0.2154], r: 0.0055, mode: 'enhance', align: { c: [0.497, 0.5], r: 0.165 } } },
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
  astherion: {
    src: 'scenes/astherion.webp',
    w: 2048,
    h: 1152,
    focus: [0.5, 0.42],
    shots: { visor: [0.418, 0.168, 0.154, 0.214] },
    surfaces: { hud: [0.437, 0.196, 0.116, 0.154] },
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
    w: 1152,
    h: 2048,
    focus: [0.5, 0.45],
    shots: { scroll: [0.14, 0.325, 0.348, 0.425] },
    surfaces: { scroll: [0.17, 0.362, 0.288, 0.358] },
    portals: { arsenal: { shape: 'circle', c: [0.5, 0.161], r: 0.115, mode: 'fog', rim: [1, 0.78, 0.42] } },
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
    w: 1152,
    h: 2048,
    focus: [0.5, 0.5],
    shots: { pageL: [0.282, 0.49, 0.222, 0.13], pageR: [0.5, 0.49, 0.222, 0.13] },
    surfaces: { book: [0.296, 0.517, 0.412, 0.09] },
    portals: { campaigns: { shape: 'rect', rect: [0.135, 0.442, 0.108, 0.07], radius: 0.003, mode: 'fog', rim: [0.55, 0.82, 1] } },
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
    w: 1152,
    h: 2048,
    focus: [0.5, 0.45],
    shots: { screen: [0.244, 0.036, 0.514, 0.352] },
    surfaces: { screen: [0.258, 0.045, 0.486, 0.334] },
    portals: { eye: { shape: 'circle', c: [0.594, 0.5747], r: 0.018, mode: 'enhance', align: { c: [0.497, 0.5], r: 0.165 } } },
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
  eye,
  astherion: {
    src: 'scenes/astherion-phone.webp',
    w: 1152,
    h: 2048,
    focus: [0.5, 0.42],
    shots: { visor: [0.392, 0.304, 0.236, 0.108] },
    surfaces: { hud: [0.402, 0.313, 0.216, 0.091] },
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
const head = [
  [0.0, 'intro', 'wide'],
  [0.07, 'intro', 'wide'],
  [1.0, 'chronicle', 'wide'],
  [1.06, 'chronicle', 'wide'],
  [1.2, 'chronicle', 'scroll'],
  [1.72, 'chronicle', 'scroll'],
  [1.82, 'chronicle', 'wide'],
  [2.0, 'arsenal', 'wide'],
  [2.06, 'arsenal', 'wide'],
]
const tail = [
  [2.72, 'arsenal', 'wide'],
  [3.0, 'campaigns', 'wide'],
  [3.05, 'campaigns', 'wide'],
  [3.18, 'campaigns', 'screen'],
  [3.76, 'campaigns', 'screen'],
  [3.85, 'campaigns', 'wide'],
  [4.0, 'eye', 'wide'],
  [4.05, 'eye', 'wide'],
  [4.3, 'astherion', 'wide'],
  [4.36, 'astherion', 'wide'],
  [4.48, 'astherion', 'visor'],
  [6.0, 'astherion', 'visor'],
]

const surfaces = (bookRef) => [
  { sel: '#chronicle .surface', scene: 'chronicle', rect: 'scroll', kref: 'scroll', read: [1.22, 1.7] },
  { sel: '#arsenal .surface', scene: 'arsenal', rect: 'book', kref: bookRef },
  { sel: '#campaigns .surface', scene: 'campaigns', rect: 'screen', kref: 'screen', read: [3.2, 3.74] },
  { sel: '#astherion .surface', scene: 'astherion', rect: 'hud', kref: 'visor', read: [4.5, 4.94], when: [-1, 4.98] },
  { sel: '#frontier .surface', scene: 'astherion', rect: 'hud', kref: 'visor', read: [5.08, 5.75], when: [5.02, 99] },
]

export const DESKTOP = {
  scenes: DESKTOP_SCENES,
  timeline: [...head, [2.2, 'arsenal', 'book'], [2.62, 'arsenal', 'book'], ...tail],
  surfaces: surfaces('book'),
}

export const PHONE = {
  scenes: PHONE_SCENES,
  timeline: [...head, [2.2, 'arsenal', 'pageL'], [2.38, 'arsenal', 'pageL'], [2.48, 'arsenal', 'pageR'], [2.64, 'arsenal', 'pageR'], ...tail],
  surfaces: surfaces('pageL'),
}
