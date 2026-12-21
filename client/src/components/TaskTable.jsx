import { Link } from 'react-router-dom';
import { AlertTriangle, Eye, Pencil, Trash2 } from 'lucide-react';
import PriorityBadge from './PriorityBadge';
import { STATUSES } from '../utils/constants';
import { formatDate, getDeadlineMeta, isTaskOverdue } from '../utils/dateUtils';

export default function TaskTable({
  tasks,
  onStatusChange,
  onDeleteRequest,
  updatingId = null,
}) {
  return (
    <div className="card">
      <div className="table-scroll">
        <table className="task-table">
          <thead>
            <tr>
              <th>Task</th>
              <th>Category</th>
              <th>Priority</th>
              <th>Status</th>
              <th>Due Date</th>
              <th>Created</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {tasks.map((task) => {
              const taskId = task.id || task._id;
              const overdue = isTaskOverdue(task);
              const deadline = getDeadlineMeta(task);
              const isCompleted = task.status === 'Completed';
              const statusSlug = task.status.toLowerCase().replace(/\s+/g, '-');

              return (
                <tr key={taskId}>
                  <td className="task-cell-main">
                    <Link
                      to={`/tasks/${taskId}`}
                      className={`task-title-link ${isCompleted ? 'completed' : ''}`}
                    >
                      {task.title}
                    </Link>
                    {task.description && (
                      <div className="task-desc-snippet">{task.description}</div>
                    )}
                  </td>

                  <td>
                    <span className="category-chip">{task.category}</span>
                  </td>

                  <td>
                    <PriorityBadge priority={task.priority} />
                  </td>

                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <select
                        className={`status-inline-select status-${statusSlug}`}
                        value={task.status}
                        onChange={(e) => onStatusChange(taskId, e.target.value)}
                        disabled={updatingId === taskId}
                        aria-label={`Change status for ${task.title}`}
                      >
                        {STATUSES.map((status) => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                        ))}
                      </select>
                      {overdue && (
                        <span className="badge badge-overdue" title="Past due date">
                          <AlertTriangle size={11} aria-hidden="true" />
                          Overdue
                        </span>
                      )}
                    </div>
                  </td>

                  <td>
                    <div className="due-date-cell tabular-nums">
                      <span className={`due-date-primary ${overdue ? 'overdue' : ''}`}>
                        {formatDate(task.dueDate, '—')}
                      </span>
                      {task.dueDate && !isCompleted && (
                        <span className={`due-date-sub ${overdue ? 'overdue' : ''}`}>
                          {deadline.label}
                        </span>
                      )}
                    </div>
                  </td>

                  <td className="tabular-nums" style={{ color: 'var(--text-muted)', whiteSpace: 'nowrap', fontSize: 12.5 }}>
                    {formatDate(task.createdAt, '—')}
                  </td>

                  <td>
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
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
