import './ErrorMessage.css'

/**
 * Friendly error / empty-state panel with an optional retry action.
 * @param {{ title?: string, message: string, onRetry?: () => void, variant?: 'error' | 'empty' }} props
 */
export default function ErrorMessage({
  title,
  message,
  onRetry,
  variant = 'error',
}) {
  const isEmpty = variant === 'empty'
  return (
    <div className={`error-state error-state--${variant}`} role="alert">
      <div className="error-state__icon" aria-hidden="true">
        {isEmpty ? '📰' : '⚠️'}
      </div>
      <h3 className="error-state__title">
        {title || (isEmpty ? 'Nothing to show yet' : 'Something went wrong')}
      </h3>
      <p className="error-state__message">{message}</p>
      {onRetry && (
        <button type="button" className="error-state__retry" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  )
}
