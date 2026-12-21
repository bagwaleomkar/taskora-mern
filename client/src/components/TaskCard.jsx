import { Link } from 'react-router-dom';
import { Calendar, Eye, Pencil, Trash2 } from 'lucide-react';
import PriorityBadge from './PriorityBadge';
import StatusBadge from './StatusBadge';
import { STATUSES } from '../utils/constants';
import { formatDate, getDeadlineMeta, isTaskOverdue } from '../utils/dateUtils';

export default function TaskCard({
  task,
  onStatusChange,
  onDeleteRequest,
  updatingId = null,
}) {
  const taskId = task.id || task._id;
  const overdue = isTaskOverdue(task);
  const deadline = getDeadlineMeta(task);
  const isCompleted = task.status === 'Completed';
  const isUpdating = updatingId === taskId;

  return (
    <article className={`task-card ${overdue ? 'overdue' : ''}`}>
      <div className="task-card-top">
        <span className="category-chip">{task.category}</span>
        <PriorityBadge priority={task.priority} />
      </div>

      <div>
        <Link
          to={`/tasks/${taskId}`}
          className={`task-card-title ${isCompleted ? 'completed' : ''}`}
        >
          {task.title}
        </Link>
        <p className="task-card-desc">
          {task.description || 'No description provided for this task.'}
        </p>
      </div>

      <div className="task-card-meta">
        <span className={`task-card-due ${overdue ? 'overdue' : ''}`}>
          <Calendar size={13} aria-hidden="true" />
          {task.dueDate ? formatDate(task.dueDate) : 'No due date'}
          {overdue && ` · ${deadline.label}`}
        </span>
        <StatusBadge status={task.status} isOverdue={overdue} showOverdue={false} />
      </div>

      <div className="task-card-footer">
        <select
          className={`status-inline-select status-${task.status
            .toLowerCase()
            .replace(/\s+/g, '-')}`}
          value={task.status}
          onChange={(e) => onStatusChange(taskId, e.target.value)}
          disabled={isUpdating}
          aria-label={`Change status for ${task.title}`}
        >
          {STATUSES.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>

        <div className="row-actions">
          <Link
            to={`/tasks/${taskId}`}
            className="icon-btn"
            title="View details"
            aria-label={`View ${task.title}`}
          >
            <Eye size={16} />
          </Link>
          <Link
            to={`/tasks/${taskId}/edit`}
            className="icon-btn primary"
            title="Edit task"
            aria-label={`Edit ${task.title}`}
          >
            <Pencil size={15} />
          </Link>
          <button
            type="button"
            className="icon-btn danger"
            onClick={() => onDeleteRequest(task)}
            title="Delete task"
            aria-label={`Delete ${task.title}`}
          >
            <Trash2 size={15} />
          </button>
        </div>
      </div>
    </article>
  );
}
