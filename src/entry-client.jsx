import './styles.css'
import { useEffect } from 'react'
import { hydrateRoot } from 'react-dom/client'
import HomePage from './components/HomePage.jsx'
import AstherionPage from './components/AstherionPage.jsx'

const root = document.getElementById('root')
const Page = root.dataset.page === 'astherion' ? AstherionPage : HomePage

// Motion starts only once React has finished hydrating and committed the page, never during hydration:
// the motion code moves some nodes (the book's pages) and holds on to others (the canvas, the name), so it
// must see the final DOM. Content never waits on it.
function startMotion() {
  if (document.documentElement.getAttribute('data-motion') !== 'on') return
  import('./motion/climb.js')
    .then((m) => m.start(root.dataset.page))
    .catch((err) => {
      console.warn('motion unavailable', err)
      document.documentElement.setAttribute('data-motion', 'still')
    })
}

function App() {
  useEffect(() => {
    startMotion()
  }, [])
  return <Page />
}

hydrateRoot(root, <App />, {
  onRecoverableError(error) {
    console.warn('hydration', error && error.message)
  },
})
