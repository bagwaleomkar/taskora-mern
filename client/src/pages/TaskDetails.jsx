import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Folder,
  Hash,
  LoaderCircle,
  Pencil,
  Trash2,
} from 'lucide-react';
import { deleteTask, getTaskById, updateTaskStatus } from '../services/taskService';
import { useToast } from '../hooks/useToast';
import { STATUSES } from '../utils/constants';
import {
  formatDate,
  formatDateTime,
  getDeadlineMeta,
  isTaskOverdue,
} from '../utils/dateUtils';
import StatusBadge from '../components/StatusBadge';
import PriorityBadge from '../components/PriorityBadge';
import DeleteConfirmationModal from '../components/DeleteConfirmationModal';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';

const STEP_ICONS = {
  Pending: Clock,
  'In Progress': LoaderCircle,
  Completed: CheckCircle2,
};

export default function TaskDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadTask = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await getTaskById(id);
      setTask(response.data);
    } catch (err) {
      setError(err.message || 'Could not retrieve task details.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadTask();
  }, [loadTask]);

  const handleStatusUpdate = async (nextStatus) => {
    if (!task || task.status === nextStatus) return;
    setUpdatingStatus(true);
    try {
      const response = await updateTaskStatus(id, nextStatus);
      setTask(response.data);
      toast.success(`Task status updated to ${nextStatus}.`);
    } catch (err) {
      toast.error(err.message || 'Failed to update status.');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleDeleteConfirm = async () => {
    setIsDeleting(true);
    try {
      await deleteTask(id);
      toast.success('Task deleted successfully.');
      navigate('/tasks');
    } catch (err) {
      toast.error(err.message || 'Failed to delete task.');
      setIsDeleting(false);
    }
  };

  if (loading) {
    return <LoadingSpinner label="Loading task details..." />;
  }

  if (error || !task) {
    return (
      <div>
        <Link to="/tasks" className="breadcrumb-link">
          <ArrowLeft size={15} aria-hidden="true" />
          Back to All Tasks
        </Link>
        <ErrorMessage
          title="Task not found"
          message={error || 'The requested task does not exist or may have been deleted.'}
          onRetry={loadTask}
        />
      </div>
    );
  }

  const overdue = isTaskOverdue(task);
  const deadline = getDeadlineMeta(task);

  return (
    <div>
      <Link to="/tasks" className="breadcrumb-link">
        <ArrowLeft size={15} aria-hidden="true" />
        Back to All Tasks
      </Link>

      <div className="page-header">
        <div>
          <h1 className="page-title">Task Details</h1>
          <p className="page-description">
            Review complete task details and transition workflow status.
          </p>
        </div>
        <div className="page-actions">
          <Link to={`/tasks/${id}/edit`} className="btn btn-secondary">
            <Pencil size={15} aria-hidden="true" />
            Edit Task
          </Link>
          <button
            type="button"
            className="btn btn-danger-outline"
            onClick={() => setShowDeleteModal(true)}
          >
            <Trash2 size={15} aria-hidden="true" />
            Delete
          </button>
        </div>
      </div>

      {overdue && (
        <div className="overdue-banner" role="alert">
          <AlertTriangle size={18} aria-hidden="true" />
          <span>
            This task is <strong>{deadline.label.toLowerCase()}</strong> (was due on{' '}
            {formatDate(task.dueDate)}). Mark it as Completed once finished or update its due date.
          </span>
        </div>
      )}

      <div className="details-grid">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Main task card */}
          <section className="card">
            <div className="card-body">
              <div className="details-header-badges">
                <StatusBadge status={task.status} isOverdue={overdue} />
                <PriorityBadge priority={task.priority} />
                <span className="category-chip">{task.category}</span>
              </div>

              <h2 className="details-title">{task.title}</h2>

              <div
                style={{
                  marginTop: 20,
                  paddingTop: 18,
                  borderTop: '1px solid var(--border)',
                }}
              >
                <div className="analytics-section-title">Description</div>
                {task.description ? (
                  <p className="details-description">{task.description}</p>
                ) : (
                  <p style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>
                    No description was provided for this task. Click &ldquo;Edit Task&rdquo; to add notes or details.
                  </p>
                )}
              </div>
            </div>
          </section>

          {/* Status Workflow Stepper */}
          <section className="card">
            <div className="card-header">
              <div>
                <h3 className="card-title">Status Workflow</h3>
                <p className="card-subtitle">
                  Move this task smoothly between Pending, In Progress, and Completed
                </p>
              </div>
            </div>
            <div className="card-body">
              <div className="status-stepper">
                {STATUSES.map((statusOption) => {
                  const Icon = STEP_ICONS[statusOption];
                  const isActive = task.status === statusOption;
                  return (
                    <button
                      key={statusOption}
                      type="button"
                      disabled={updatingStatus}
                      className={`step-btn ${
                        isActive ? 'active' : ''
                      } ${isActive && statusOption === 'Completed' ? 'completed' : ''}`}
                      onClick={() => handleStatusUpdate(statusOption)}
                    >
                      <Icon size={16} aria-hidden="true" />
                      {statusOption}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        </div>

        {/* Metadata Sidebar */}
        <aside className="card">
          <div className="card-header">
            <h3 className="card-title">Task Metadata</h3>
          </div>
          <div className="card-body">
            <div className="meta-list">
              <div className="meta-row">
                <span className="meta-key">
                  <Folder size={14} aria-hidden="true" /> Category
                </span>
                <span className="meta-value">{task.category}</span>
              </div>

              <div className="meta-row">
                <span className="meta-key">Priority</span>
                <span className="meta-value">
                  <PriorityBadge priority={task.priority} />
                </span>
              </div>

              <div className="meta-row">
                <span className="meta-key">
                  <Calendar size={14} aria-hidden="true" /> Due Date
                </span>
                <span className="meta-value tabular-nums">
                  {formatDate(task.dueDate, 'Not set')}
                  {task.dueDate && task.status !== 'Completed' && (
                    <div style={{ marginTop: 4 }}>
                      <span className={`deadline-tag ${deadline.tone}`}>
                        {deadline.label}
                      </span>
                    </div>
                  )}
                </span>
              </div>

              <div className="meta-row">
                <span className="meta-key">Created</span>
                <span className="meta-value tabular-nums">
                  {formatDateTime(task.createdAt)}
                </span>
              </div>

              <div className="meta-row">
                <span className="meta-key">Last Updated</span>
                <span className="meta-value tabular-nums">
                  {formatDateTime(task.updatedAt)}
                </span>
              </div>

              <div className="meta-row">
                <span className="meta-key">
                  <Hash size={14} aria-hidden="true" /> Task ID
                </span>
                <span className="meta-value">
                  <span className="meta-id">{task.id || task._id}</span>
                </span>
              </div>
            </div>
          </div>
        </aside>
      </div>

      <DeleteConfirmationModal
        isOpen={showDeleteModal}
        taskTitle={task.title}
        isDeleting={isDeleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setShowDeleteModal(false)}
      />
    </div>
  );
}
