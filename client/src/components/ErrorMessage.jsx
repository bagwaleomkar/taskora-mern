import { AlertCircle, RefreshCw } from 'lucide-react';

export default function ErrorMessage({
  title = 'Unable to load data',
  message = 'An unexpected error occurred. Please try again.',
  onRetry,
}) {
  return (
    <div className="error-box" role="alert">
      <div className="error-box-main">
        <AlertCircle size={19} style={{ flexShrink: 0, marginTop: 1 }} aria-hidden="true" />
        <div>
          <div className="error-box-title">{title}</div>
          <div className="error-box-msg">{message}</div>
        </div>
      </div>
      {onRetry && (
        <button type="button" className="btn btn-secondary btn-sm" onClick={onRetry}>
          <RefreshCw size={14} aria-hidden="true" />
          Retry
        </button>
      )}
    </div>
  );
}
