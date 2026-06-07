import { useCallback, useEffect, useRef, useState } from 'react'

import { fetchCategories, fetchHeadlines } from './api/client.js'
import ChatWidget from './components/ChatWidget.jsx'
import Header from './components/Header.jsx'
import Hero from './components/Hero.jsx'
import NewsGrid from './components/NewsGrid.jsx'
import { CATEGORIES, DEFAULT_CATEGORY, labelFor } from './constants/categories.js'
import './App.css'

const HEADLINE_COUNT = 3

export default function App() {
  const [categories, setCategories] = useState(CATEGORIES)
  const [activeCategory, setActiveCategory] = useState(DEFAULT_CATEGORY)
  const [articles, setArticles] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetchIdRef = useRef(0)

  // Try to refine the nav with the backend's live category list (falls back
  // to the static list, which is always valid). Non-blocking.
  useEffect(() => {
    let active = true
    fetchCategories()
      .then((cats) => {
        if (!active || !Array.isArray(cats) || cats.length === 0) return
        // Merge backend ids with our polished labels.
        const merged = cats.map((c) => ({ id: c.id, label: labelFor(c.id) }))
        setCategories(merged)
      })
      .catch(() => {
        /* keep static fallback; news fetch surfaces any real outage */
      })
    return () => {
      active = false
    }
  }, [])

  const loadHeadlines = useCallback(async (category) => {
    const requestId = ++fetchIdRef.current
    setLoading(true)
    setError(null)

    try {
      const data = await fetchHeadlines(category, HEADLINE_COUNT)
      // Ignore responses from superseded requests (rapid category switching).
      if (requestId !== fetchIdRef.current) return
      setArticles(Array.isArray(data.articles) ? data.articles : [])
    } catch (err) {
      if (requestId !== fetchIdRef.current) return
      setError(err.message || 'Failed to load the news.')
      setArticles([])
    } finally {
      if (requestId === fetchIdRef.current) setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadHeadlines(activeCategory)
  }, [activeCategory, loadHeadlines])

  const handleSelectCategory = (id) => {
    if (id === activeCategory) {
      // Re-selecting the active category scrolls back to the news section.
      document.getElementById('news')?.scrollIntoView({ behavior: 'smooth' })
      return
    }
    setActiveCategory(id)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className="app">
      <Header
        categories={categories}
        activeCategory={activeCategory}
        onSelectCategory={handleSelectCategory}
      />

      <main>
        <Hero category={labelFor(activeCategory)} />
        <NewsGrid
          categoryLabel={labelFor(activeCategory)}
          articles={articles}
          loading={loading}
          error={error}
          onRetry={() => loadHeadlines(activeCategory)}
        />
      </main>

      <footer className="app__footer">
        <div className="container app__footer-inner">
          <span className="app__footer-brand">
            NEWS<span className="app__footer-accent">AI</span>
          </span>
          <p>
            AI-powered newspaper · Headlines via NewsAPI · Answers grounded in
            live, cited sources.
          </p>
          <p className="app__footer-fine">
            © {new Date().getFullYear()} NEWS AI. For demonstration purposes.
          </p>
        </div>
      </footer>

      <ChatWidget activeCategory={activeCategory} />
    </div>
  )
}
