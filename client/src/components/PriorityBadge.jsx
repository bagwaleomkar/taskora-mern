const PRIORITY_CLASS_MAP = {
  Low: 'badge-priority-low',
  Medium: 'badge-priority-medium',
  High: 'badge-priority-high',
};

export default function PriorityBadge({ priority }) {
  const cls = PRIORITY_CLASS_MAP[priority] || 'badge-priority-medium';
  return (
    <span className={`badge ${cls}`}>
      <span className="badge-dot" aria-hidden="true" />
      {priority}
    </span>
  );
}
