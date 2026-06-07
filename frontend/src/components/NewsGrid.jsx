import ErrorMessage from './ErrorMessage.jsx'
import NewsCard from './NewsCard.jsx'
import Spinner from './Spinner.jsx'
import './NewsGrid.css'

/**
 * The main news section. Handles its own loading / error / empty / loaded
 * states so the parent only has to pass data down.
 */
export default function NewsGrid({
  categoryLabel,
  articles,
  loading,
  error,
  onRetry,
}) {
  return (
    <section className="news-section" id="news">
      <div className="container">
        <div className="news-section__head">
          <h2 className="news-section__title">
            <span className="news-section__rule" aria-hidden="true" />
            {categoryLabel} Headlines
          </h2>
          <p className="news-section__hint">Top stories, refreshed live</p>
        </div>

        {loading && <Spinner label="Loading latest news…" />}

        {!loading && error && (
          <ErrorMessage message={error} onRetry={onRetry} />
        )}

        {!loading && !error && articles.length === 0 && (
          <ErrorMessage
            variant="empty"
            title="No news found"
            message={`We couldn't find any ${categoryLabel.toLowerCase()} stories right now. Try another category.`}
            onRetry={onRetry}
          />
        )}

        {!loading && !error && articles.length > 0 && (
          <div className="news-grid">
            {articles.map((article, i) => (
              <NewsCard
                key={article.url || `${article.title}-${i}`}
                article={article}
                index={i}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
