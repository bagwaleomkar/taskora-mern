import { ClipboardList } from 'lucide-react';

export default function EmptyState({
  icon: Icon = ClipboardList,
  title = 'No tasks found',
  description = 'Get started by creating your first task to track progress here.',
  action = null,
  compact = false,
}) {
  return (
    <div className={`empty-state ${compact ? 'compact' : ''}`}>
      <div className="empty-icon">
        <Icon size={24} aria-hidden="true" />
      </div>
      <h3 className="empty-title">{title}</h3>
      <p className="empty-description">{description}</p>
      {action}
    </div>
  );
}
