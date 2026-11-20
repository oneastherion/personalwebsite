// The scholar's book. On the flat close-up of the open book, the Arsenal is set as pages that turn as you
// scroll. The words stay in the page HTML once: the groups are moved from the plain list into the pages.
// Each leaf is a sheet with two faces, printed on the same paper as the photograph (a crop of the close-up),
// so a sheet lifting off the page looks like the page itself turning.
//   spread (desktop): both pages in view. A title page on the left, a group on every page after it.
//   single (phone):   the right-hand page in view, two groups a page, each sheet turning away to the left.

const ROMAN = ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x']
const smooth = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x))

const el = (cls, children = []) => {
  const d = document.createElement('div')
  d.className = cls
  children.forEach((c) => c && d.appendChild(c))
  return d
}

// a page region of the photograph as a background for an element covering exactly that region
const paper = (node, src, r) => {
  node.style.backgroundImage = `url(${src})`
  node.style.backgroundSize = `${100 / r[2]}% ${100 / r[3]}%`
  node.style.backgroundPosition = `${(100 * r[0]) / (1 - r[2])}% ${(100 * r[1]) / (1 - r[3])}%`
}

export function createBook(surface, { mode, src, pages }) {
  const source = surface.querySelector('.book__source')
  if (!source) return null
  const title = source.querySelector('.book__title')
  const groups = [...source.querySelectorAll('.skillset')]
  const wide = mode === 'spread'
  const content = wide
    ? [[title], ...groups.map((g) => [g])]
    : [[title, groups[0]], [groups[1], groups[2]], [groups[3], groups[4]], [groups[5], groups[6]]]

  const page = (i, side) => {
    const nodes = content[i] || []
    const text = el('page__text', nodes)
    if (i === 0) text.classList.add('page__text--title')
    const folio = el('folio')
    folio.textContent = ROMAN[i] || ''
    folio.setAttribute('aria-hidden', 'true')
    return el(`page page--${side}`, [text, nodes.length ? folio : null])
  }

  const book = el(`book book--${wide ? 'spread' : 'single'}`)
  const leaves = []
  if (wide) {
    // base pages: the first left page and the last right page; the sheets between them turn
    book.appendChild(el('book__base book__base--l', [page(0, 'l')]))
    book.appendChild(el('book__base book__base--r', [page(content.length - 1, 'r')]))
    const n = (content.length - 2) / 2
    for (let i = 0; i < n; i++) {
      const front = el('leaf__face leaf__face--front', [page(2 * i + 1, 'r')])
      const back = el('leaf__face leaf__face--back', [page(2 * i + 2, 'l')])
      paper(front, src, pages.right)
      paper(back, src, pages.left)
      leaves.push(el('leaf', [front, back]))
    }
  } else {
    book.appendChild(el('book__base book__base--r', [page(content.length - 1, 'r')]))
    for (let i = 0; i < content.length - 1; i++) {
      const front = el('leaf__face leaf__face--front', [page(i, 'r')])
      const back = el('leaf__face leaf__face--back')
      paper(front, src, pages.right)
      paper(back, src, pages.left)
      leaves.push(el('leaf', [front, back]))
    }
  }
  leaves.forEach((l) => book.appendChild(l))
  source.classList.add('is-bound')
  surface.appendChild(book)

  let last = ''
  return {
    // read: [T0, T1], the stretch of the story spent on the open book. Each turn takes half a step.
    update(T, read) {
      const n = leaves.length
      const step = (read[1] - read[0]) / (n + 0.5)
      const key = leaves
        .map((leaf, i) => {
          const p = smooth((T - (read[0] + (i + 0.6) * step)) / (0.45 * step))
          return p.toFixed(3)
        })
        .join(',')
      if (key === last) return
      last = key
      key.split(',').forEach((v, i) => {
        const p = Number(v)
        const leaf = leaves[i]
        leaf.style.transform = `rotateY(${(-179.5 * p).toFixed(2)}deg)`
        leaf.style.setProperty('--p', v)
        // unturned sheets: the first on top; turned sheets: the last turned on top
        leaf.style.zIndex = String(p < 0.5 ? 50 - i : 50 + i)
      })
    },
  }
}
