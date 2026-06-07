import { useState } from 'react'

import ThemeToggle from './ThemeToggle.jsx'
import './Header.css'

/**
 * Sticky header: brand, category navigation (with active highlight),
 * a current-date line, and the dark-mode toggle. Collapses to a
 * hamburger-driven drawer on mobile.
 */
export default function Header({ categories, activeCategory, onSelectCategory }) {
  const [menuOpen, setMenuOpen] = useState(false)

  const today = new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })

  const handleSelect = (id) => {
    onSelectCategory(id)
    setMenuOpen(false)
  }

  return (
    <header className="header">
      <div className="header__bar container">
        <button
          type="button"
          className="header__brand"
          onClick={() => handleSelect(activeCategory)}
          aria-label="NEWS AI home"
        >
          <span className="header__logo-mark">N</span>
          <span className="header__logo-text">
            NEWS<span className="header__logo-accent">AI</span>
          </span>
        </button>

        <p className="header__date">{today}</p>

        <div className="header__actions">
          <ThemeToggle />
          <button
            type="button"
            className={`header__hamburger ${menuOpen ? 'is-open' : ''}`}
            aria-label="Toggle navigation menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((o) => !o)}
          >
            <span />
            <span />
            <span />
          </button>
        </div>
      </div>

      <nav className={`header__nav ${menuOpen ? 'is-open' : ''}`} aria-label="News categories">
        <ul className="header__nav-list container">
          {categories.map((cat) => (
            <li key={cat.id}>
              <button
                type="button"
                className={`header__nav-link ${
                  activeCategory === cat.id ? 'is-active' : ''
                }`}
                aria-current={activeCategory === cat.id ? 'page' : undefined}
                onClick={() => handleSelect(cat.id)}
              >
                {cat.label}
              </button>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  )
}
