import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { getTaskById, updateTask } from '../services/taskService';
import { useToast } from '../hooks/useToast';
import TaskForm from '../components/TaskForm';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';

export default function EditTask() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState([]);

  const fetchTask = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const response = await getTaskById(id);
      setTask(response.data);
    } catch (err) {
      setLoadError(err.message || 'Failed to load task details.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchTask();
  }, [fetchTask]);

  const handleSubmit = async (payload) => {
    setIsSubmitting(true);
    setSubmitError(null);
    setFieldErrors([]);

    try {
      await updateTask(id, payload);
      toast.success('Task updated successfully.');
      navigate(`/tasks/${id}`);
    } catch (err) {
      setSubmitError(err.message || 'Failed to update task.');
      setFieldErrors(err.fieldErrors || []);
      toast.error(err.message || 'Failed to update task.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return <LoadingSpinner label="Loading task for editing..." />;
  }

  return (
    <div className="form-page-wrap">
      <Link to={task ? `/tasks/${id}` : '/tasks'} className="breadcrumb-link">
        <ArrowLeft size={15} aria-hidden="true" />
        {task ? 'Back to Task Details' : 'Back to All Tasks'}
      </Link>

      {loadError ? (
        <ErrorMessage
          title="Task unavailable"
          message={loadError}
          onRetry={fetchTask}
        />
      ) : (
        <>
          <div className="page-header">
            <div>
              <h1 className="page-title">Edit Task</h1>
              <p className="page-description">
                Update any field below and save changes to MongoDB.
              </p>
            </div>
          </div>

          {submitError && (
            <ErrorMessage title="Unable to save changes" message={submitError} />
          )}

          <div className="card">
            <div className="card-body">
              <TaskForm
                initialValues={task}
                submitLabel="Save Changes"
                isSubmitting={isSubmitting}
                serverErrors={fieldErrors}
                onSubmit={handleSubmit}
                onCancel={() => navigate(`/tasks/${id}`)}
              />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
