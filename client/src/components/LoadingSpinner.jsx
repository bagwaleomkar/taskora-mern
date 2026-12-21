export default function LoadingSpinner({ label = 'Loading...', compact = false }) {
  return (
    <div className="spinner-wrap" role="status" aria-live="polite" style={compact ? { padding: '24px 12px' } : undefined}>
      <div className={`spinner ${compact ? 'sm' : ''}`} />
      <span>{label}</span>
    </div>
  );
}
