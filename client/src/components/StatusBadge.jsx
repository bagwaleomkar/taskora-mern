import { AlertTriangle } from 'lucide-react';

const STATUS_CLASS_MAP = {
  Pending: 'badge-pending',
  'In Progress': 'badge-in-progress',
  Completed: 'badge-completed',
};

export default function StatusBadge({ status, isOverdue = false, showOverdue = true }) {
  const statusClass = STATUS_CLASS_MAP[status] || 'badge-pending';

  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
      <span className={`badge ${statusClass}`}>
        <span className="badge-dot" aria-hidden="true" />
        {status}
      </span>
      {showOverdue && isOverdue && status !== 'Completed' && (
        <span className="badge badge-overdue">
          <AlertTriangle size={12} aria-hidden="true" />
          Overdue
        </span>
      )}
    </span>
  );
}
