function getPct(count, total) {
  if (!total) return 0;
  return Math.round((count / total) * 100);
}

/**
 * Renders live Task Status Overview (SVG donut ring + bars)
 * and Priority / Category Distribution using pure React, SVG, and CSS.
 */
export default function AnalyticsCharts({ stats }) {
  const {
    total = 0,
    completed = 0,
    inProgress = 0,
    pending = 0,
    overdue = 0,
    completionPercentage = 0,
    byPriority = { High: 0, Medium: 0, Low: 0 },
    byCategory = [],
  } = stats;

  const radius = 60;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference - (completionPercentage / 100) * circumference;

  const statusRows = [
    { label: 'Completed', count: completed, tone: 'success', color: '#059669' },
    { label: 'In Progress', count: inProgress, tone: 'info', color: '#2563eb' },
    { label: 'Pending', count: pending, tone: 'slate', color: '#64748b' },
    { label: 'Overdue', count: overdue, tone: 'danger', color: '#dc2626' },
  ];

  const priorityRows = [
    { label: 'High Priority', count: byPriority.High || 0, tone: 'danger', color: '#dc2626' },
    { label: 'Medium Priority', count: byPriority.Medium || 0, tone: 'warning', color: '#d97706' },
    { label: 'Low Priority', count: byPriority.Low || 0, tone: 'slate', color: '#64748b' },
  ];

  return (
    <div className="dashboard-grid-2">
      {/* Status Overview + Completion Ring */}
      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Task Status Overview</h2>
            <p className="card-subtitle">Live distribution across all records in MongoDB</p>
          </div>
        </div>
        <div className="card-body">
          <div className="donut-layout">
            <div className="donut-wrapper" aria-label={`Completion rate ${completionPercentage}%`}>
              <svg width="152" height="152" viewBox="0 0 152 152">
                <circle
                  cx="76"
                  cy="76"
                  r={radius}
                  fill="none"
                  stroke="#eef2f6"
                  strokeWidth="14"
                />
                <circle
                  cx="76"
                  cy="76"
                  r={radius}
                  fill="none"
                  stroke={completionPercentage === 100 ? '#059669' : '#4f46e5'}
                  strokeWidth="14"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeOffset}
                  transform="rotate(-90 76 76)"
                  style={{ transition: 'stroke-dashoffset 450ms ease' }}
                />
              </svg>
              <div className="donut-center">
                <span className="donut-percent tabular-nums">{completionPercentage}%</span>
                <span className="donut-caption">Completed</span>
              </div>
            </div>

            <div className="breakdown-list">
              {statusRows.map((row) => {
                const pct = getPct(row.count, total);
                return (
                  <div key={row.label} className="breakdown-row">
                    <div className="breakdown-row-head">
                      <span className="breakdown-label">
                        <span
                          className="breakdown-dot"
                          style={{ backgroundColor: row.color }}
                          aria-hidden="true"
                        />
                        {row.label}
                      </span>
                      <span className="breakdown-value tabular-nums">
                        {row.count}
                        <span className="breakdown-pct">({pct}%)</span>
                      </span>
                    </div>
                    <div className="progress-track thin">
                      <div
                        className={`progress-fill ${row.tone}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Priority & Category Breakdown */}
      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Priority &amp; Category Overview</h2>
            <p className="card-subtitle">Workload breakdown by urgency and workspace area</p>
          </div>
        </div>
        <div className="card-body">
          <div className="analytics-subgrid">
            <div>
              <div className="analytics-section-title">By Priority</div>
              <div className="breakdown-list">
                {priorityRows.map((row) => {
                  const pct = getPct(row.count, total);
                  return (
                    <div key={row.label} className="breakdown-row">
                      <div className="breakdown-row-head">
                        <span className="breakdown-label">
                          <span
                            className="breakdown-dot"
                            style={{ backgroundColor: row.color }}
                            aria-hidden="true"
                          />
                          {row.label}
                        </span>
                        <span className="breakdown-value tabular-nums">
                          {row.count}
                          <span className="breakdown-pct">({pct}%)</span>
                        </span>
                      </div>
                      <div className="progress-track thin">
                        <div
                          className={`progress-fill ${row.tone}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {byCategory.length > 0 && (
              <div>
                <div className="analytics-section-title">By Category</div>
                <div className="category-pills-grid">
                  {byCategory.slice(0, 6).map((item) => {
                    const catPct = getPct(item.completed, item.count);
                    return (
                      <div key={item.category} className="category-stat-box">
                        <div className="category-stat-top">
                          <span className="category-stat-name">{item.category}</span>
                          <span className="category-stat-count tabular-nums">
                            {item.completed}/{item.count}
                          </span>
                        </div>
                        <div className="progress-track thin">
                          <div
                            className="progress-fill primary"
                            style={{ width: `${catPct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
