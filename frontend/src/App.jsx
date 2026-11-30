import { useEffect, useState } from 'react'
import { flushSync } from 'react-dom'
import Library from './Library.jsx'
import { Close, Menu, Moon, Sun } from './icons.jsx'

export default function App() {
  // index.html sets the starting theme before React loads.
  const [theme, setTheme] = useState(document.documentElement.dataset.theme)
  const [navOpen, setNavOpen] = useState(false)
  const dark = theme === 'dark'

  useEffect(() => {
    if (!navOpen) return
    const onKey = (e) => e.key === 'Escape' && setNavOpen(false)
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [navOpen])

  const toggleTheme = () => {
    const next = dark ? 'light' : 'dark'
    try {
      localStorage.setItem('theme', next)
    } catch {
      // Private mode can block storage; the switch still works for this visit.
    }
    const apply = () => {
      document.documentElement.dataset.theme = next
      flushSync(() => setTheme(next))
    }
    // Browsers without view transitions, and readers who asked for less motion, switch instantly.
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    if (document.startViewTransition && !calm) document.startViewTransition(apply)
    else apply()
  }

  return (
    <>
      <header className="site-header">
        <div className="wrap header-inner">
          <a href="/" className="logo">ეტრატი</a>
          <nav id="site-nav" className={`nav${navOpen ? ' is-open' : ''}`} aria-label="მთავარი მენიუ"
            onClick={(e) => e.target.closest('a') && setNavOpen(false)}>
            <a href="/" aria-current="page">ბიბლიოთეკა</a>
            <a href="/technology/">ტექნოლოგია</a>
            <a href="/about/">ჩვენ შესახებ</a>
            <a href="/donate/" className="nav-donate">შემოწირულობა</a>
          </nav>
          <div className="header-actions">
            <a href="/donate/" className="button button-accent header-donate">შემოწირულობა</a>
            <button type="button" className="icon-button" onClick={toggleTheme} aria-pressed={dark}
              aria-label={dark ? 'ღია თემაზე გადართვა' : 'მუქ თემაზე გადართვა'}>
              {dark ? <Sun /> : <Moon />}
            </button>
            <button type="button" className="icon-button menu-button" onClick={() => setNavOpen(!navOpen)}
              aria-expanded={navOpen} aria-controls="site-nav" aria-label="მენიუ">
              {navOpen ? <Close size={20} /> : <Menu />}
            </button>
          </div>
        </div>
      </header>

      <Library />

      <footer className="site-footer">
        <div className="wrap footer-inner">
          <span>ყველა წიგნი საჯარო საკუთრებაშია.</span>
          <nav aria-label="ქვედა მენიუ">
            <a href="/request/">წიგნის შეთავაზება</a>
            <a href="/technology/inquiry/">ტექნოლოგიური მომსახურება</a>
            <a href="/contact/">კონტაქტი</a>
            <a href="https://www.gnu.org/licenses/agpl-3.0.html">AGPL-3.0</a>
          </nav>
        </div>
      </footer>
    </>
  )
}
