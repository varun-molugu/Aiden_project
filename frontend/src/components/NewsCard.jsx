import { useState } from 'react'

import './NewsCard.css'

const FALLBACK_IMAGE =
  'data:image/svg+xml;charset=UTF-8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="360">
       <rect width="600" height="360" fill="#e3ddd0"/>
       <text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle"
             font-family="Georgia, serif" font-size="28" fill="#9a948a">NEWS AI</text>
     </svg>`
  )

function formatDate(value) {
  if (!value) return null
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

/**
 * A single newspaper article card.
 * Reads both alias forms (urlToImage/image_url, publishedAt/published_at)
 * so it works regardless of how the backend serialises field names.
 */
export default function NewsCard({ article, index = 0 }) {
  const imageSrc = article.urlToImage || article.image_url
  const [imgError, setImgError] = useState(false)
  const publishedAt = formatDate(article.publishedAt || article.published_at)

  return (
    <article className="news-card" style={{ '--i': index }}>
      <div className="news-card__media">
        <img
          src={imgError || !imageSrc ? FALLBACK_IMAGE : imageSrc}
          alt={article.title}
          loading="lazy"
          onError={() => setImgError(true)}
        />
        {article.source && <span className="news-card__source">{article.source}</span>}
      </div>

      <div className="news-card__body">
        <h3 className="news-card__title">{article.title}</h3>
        {article.description && (
          <p className="news-card__desc">{article.description}</p>
        )}

        <div className="news-card__footer">
          <div className="news-card__meta">
            {article.author && (
              <span className="news-card__author" title={article.author}>
                {article.author}
              </span>
            )}
            {publishedAt && <time className="news-card__date">{publishedAt}</time>}
          </div>

          {article.url && (
            <a
              className="news-card__link"
              href={article.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              Read More
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <line x1="7" y1="17" x2="17" y2="7" />
                <polyline points="7 7 17 7 17 17" />
              </svg>
            </a>
          )}
        </div>
      </div>
    </article>
  )
}
