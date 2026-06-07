import './Hero.css'

/**
 * Editorial hero banner shown above the news grid.
 * @param {{ category: string }} props - the active category label.
 */
export default function Hero({ category }) {
  return (
    <section className="hero">
      <div className="container hero__inner">
        <span className="hero__eyebrow">Powered by AI · Updated live</span>
        <h1 className="hero__title">
          Stay Updated With <span className="hero__title-accent">The Latest News</span>
        </h1>
        <p className="hero__subtitle">
          Your AI-curated front page. Browse top headlines across every beat, and
          ask our assistant anything about today&apos;s stories — answered with
          real, cited sources.
        </p>
        {category && (
          <div className="hero__chip" aria-live="polite">
            <span className="hero__chip-dot" />
            Now reading: <strong>{category}</strong>
          </div>
        )}
      </div>
    </section>
  )
}
