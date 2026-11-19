// The zoom-through scenes, in story order. Coordinates are fractions of the image.
// portal: where the next scene appears (circle: cx, cy, r as a fraction of width; rect: x, y, w, h).
// focus: the point kept on screen when the image is cropped to cover the viewport.
// The first entry is the intro: no image, a sun in screen space behind the name.

const intro = { id: 'intro', portal: { shape: 'circle', cy: 0.36, r: 0.2 } }

export const SCENES = [
  intro,
  {
    id: 'chronicle',
    src: 'scenes/chronicle.webp',
    w: 2048,
    h: 1152,
    focus: [0.5, 0.42],
    portal: { shape: 'circle', cx: 0.5, cy: 0.127, r: 0.0625 },
  },
  {
    id: 'arsenal',
    src: 'scenes/arsenal.webp',
    w: 2048,
    h: 1152,
    focus: [0.5, 0.52],
    portal: { shape: 'rect', x: 0.372, y: 0.5, w: 0.256, h: 0.23, radius: 0.004 },
  },
  {
    id: 'campaigns',
    src: 'scenes/campaigns.webp',
    w: 2048,
    h: 1152,
    focus: [0.5, 0.4],
    portal: { shape: 'rect', x: 0.544, y: 0.211, w: 0.214, h: 0.267, radius: 0.004 },
  },
  {
    id: 'astherion',
    src: 'scenes/astherion.webp',
    w: 2048,
    h: 1152,
    focus: [0.5, 0.42],
    dive: [0.831, 0.167],
    diveScale: 2.2,
  },
]

// Phone versions are recomposed for a tall screen, with their own portals.
export const SCENES_PHONE = [
  intro,
  {
    id: 'chronicle',
    src: 'scenes/chronicle-phone.webp',
    w: 1152,
    h: 2048,
    focus: [0.5, 0.45],
    portal: { shape: 'circle', cx: 0.5, cy: 0.161, r: 0.117 },
  },
  {
    id: 'arsenal',
    src: 'scenes/arsenal-phone.webp',
    w: 1152,
    h: 2048,
    focus: [0.5, 0.5],
    portal: { shape: 'rect', x: 0.262, y: 0.494, w: 0.476, h: 0.142, radius: 0.006 },
  },
  {
    id: 'campaigns',
    src: 'scenes/campaigns-phone.webp',
    w: 1152,
    h: 2048,
    focus: [0.55, 0.42],
    portal: { shape: 'rect', x: 0.452, y: 0.214, w: 0.37, h: 0.141, radius: 0.006 },
  },
  {
    id: 'astherion',
    src: 'scenes/astherion-phone.webp',
    w: 1152,
    h: 2048,
    focus: [0.5, 0.45],
    dive: [0.533, 0.109],
    diveScale: 2.2,
  },
]
