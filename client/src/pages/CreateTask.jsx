import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { createTask } from '../services/taskService';
import { useToast } from '../hooks/useToast';
import TaskForm from '../components/TaskForm';
import ErrorMessage from '../components/ErrorMessage';

export default function CreateTask() {
  const navigate = useNavigate();
  const toast = useToast();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState([]);

  const handleSubmit = async (payload) => {
    setIsSubmitting(true);
    setSubmitError(null);
    setFieldErrors([]);

    try {
      const response = await createTask(payload);
      toast.success('Task created successfully.');
      const newId = response.data?.id || response.data?._id;
      navigate(newId ? `/tasks/${newId}` : '/tasks');
    } catch (err) {
      setSubmitError(err.message || 'Failed to create task.');
      setFieldErrors(err.fieldErrors || []);
      toast.error(err.message || 'Failed to create task.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="form-page-wrap">
      <Link to="/tasks" className="breadcrumb-link">
        <ArrowLeft size={15} aria-hidden="true" />
        Back to All Tasks
      </Link>

      <div className="page-header">
        <div>
          <h1 className="page-title">Create New Task</h1>
          <p className="page-description">
            Define the task details below. It will be saved immediately to MongoDB.
          </p>
        </div>
      </div>

      {submitError && (
        <ErrorMessage title="Unable to create task" message={submitError} />
      )}

      <div className="card">
        <div className="card-body">
          <TaskForm
            submitLabel="Create Task"
            isSubmitting={isSubmitting}
            serverErrors={fieldErrors}
            onSubmit={handleSubmit}
            onCancel={() => navigate('/tasks')}
          />
        </div>
      </div>
    </div>
  );
}
