import './Spinner.css'

/**
 * Reusable loading spinner with an optional caption.
 * @param {{ label?: string, size?: number, inline?: boolean }} props
 */
export default function Spinner({ label = 'Loading…', size = 44, inline = false }) {
  return (
    <div className={inline ? 'spinner spinner--inline' : 'spinner'} role="status" aria-live="polite">
      <span
        className="spinner__ring"
        style={{ width: size, height: size }}
        aria-hidden="true"
      />
      {label && <p className="spinner__label">{label}</p>}
    </div>
  )
}
