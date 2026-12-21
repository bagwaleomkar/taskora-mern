export default function DashboardCard({
  label,
  value,
  icon: Icon,
  tone = 'indigo',
  footerText,
  progress = null,
  alert = false,
}) {
  return (
    <div className={`stat-card ${alert ? 'alert' : ''}`}>
      <div className="stat-card-top">
        <div>
          <div className="stat-label">{label}</div>
          <div className="stat-value tabular-nums">{value}</div>
        </div>
        {Icon && (
          <div className={`stat-icon ${tone}`}>
            <Icon size={20} aria-hidden="true" />
          </div>
        )}
      </div>

      {progress !== null && (
        <div className="progress-track thin" aria-label={`${label}: ${progress}%`}>
          <div
            className={`progress-fill ${tone === 'indigo' ? 'primary' : tone}`}
            style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
          />
        </div>
      )}

      {footerText && <div className="stat-foot">{footerText}</div>}
    </div>
  );
}
