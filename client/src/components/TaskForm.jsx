import { useEffect, useState } from 'react';
import { AlertCircle, Flag, Save } from 'lucide-react';
import { CATEGORIES, PRIORITIES, STATUSES } from '../utils/constants';
import { toDateInputValue } from '../utils/dateUtils';

const MAX_TITLE = 120;
const MAX_DESCRIPTION = 2000;

function validateTaskValues(values) {
  const errors = {};
  const trimmedTitle = values.title.trim();

  if (!trimmedTitle) {
    errors.title = 'Task title is required.';
  } else if (trimmedTitle.length > MAX_TITLE) {
    errors.title = `Task title cannot exceed ${MAX_TITLE} characters.`;
  }

  if (values.description.length > MAX_DESCRIPTION) {
    errors.description = `Description cannot exceed ${MAX_DESCRIPTION} characters.`;
  }

  if (!PRIORITIES.includes(values.priority)) {
    errors.priority = 'Please select a valid priority.';
  }

  if (!STATUSES.includes(values.status)) {
    errors.status = 'Please select a valid status.';
  }

  if (!values.category.trim()) {
    errors.category = 'Category is required.';
  }

  if (values.dueDate) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(values.dueDate);
    if (!match) {
      errors.dueDate = 'Please enter a valid date.';
    } else {
      const y = Number(match[1]);
      const m = Number(match[2]);
      const d = Number(match[3]);
      const parsed = new Date(Date.UTC(y, m - 1, d));
      if (
        parsed.getUTCFullYear() !== y ||
        parsed.getUTCMonth() !== m - 1 ||
        parsed.getUTCDate() !== d
      ) {
        errors.dueDate = 'Please enter a valid calendar date.';
      }
    }
  }

  return errors;
}

export default function TaskForm({
  initialValues = null,
  submitLabel = 'Create Task',
  isSubmitting = false,
  serverErrors = [],
  onSubmit,
  onCancel,
}) {
  const [values, setValues] = useState({
    title: initialValues?.title || '',
    description: initialValues?.description || '',
    priority: initialValues?.priority || 'Medium',
    status: initialValues?.status || 'Pending',
    category: initialValues?.category || 'Work',
    dueDate: toDateInputValue(initialValues?.dueDate),
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!serverErrors || serverErrors.length === 0) return;
    const mapped = {};
    for (const err of serverErrors) {
      if (err.field) mapped[err.field] = err.message;
    }
    if (Object.keys(mapped).length > 0) {
      setErrors((prev) => ({ ...prev, ...mapped }));
    }
  }, [serverErrors]);

  const categoryOptions = CATEGORIES.includes(values.category)
    ? CATEGORIES
    : [...CATEGORIES, values.category];

  const handleFieldChange = (field) => (e) => {
    const nextValue = e.target.value;
    setValues((prev) => ({ ...prev, [field]: nextValue }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const validationErrors = validateTaskValues(values);
    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    onSubmit({
      title: values.title.trim(),
      description: values.description.trim(),
      priority: values.priority,
      status: values.status,
      category: values.category.trim(),
      dueDate: values.dueDate ? values.dueDate : null,
    });
  };

  return (
    <form className="task-form" onSubmit={handleSubmit} noValidate>
      <div className="form-group">
        <div className="form-label-row">
          <label htmlFor="task-title" className="form-label">
            Task Title <span className="form-required">*</span>
          </label>
          <span className="form-counter tabular-nums">
            {values.title.length}/{MAX_TITLE}
          </span>
        </div>
        <input
          id="task-title"
          type="text"
          className={`form-input ${errors.title ? 'error' : ''}`}
          value={values.title}
          onChange={handleFieldChange('title')}
          placeholder="e.g., Implement MongoDB aggregation pipeline"
          maxLength={MAX_TITLE}
          autoFocus
        />
        {errors.title && (
          <div className="form-error">
            <AlertCircle size={13} aria-hidden="true" />
            {errors.title}
          </div>
        )}
      </div>

      <div className="form-group">
        <div className="form-label-row">
          <label htmlFor="task-description" className="form-label">
            Description
          </label>
          <span className="form-counter tabular-nums">
            {values.description.length}/{MAX_DESCRIPTION}
          </span>
        </div>
        <textarea
          id="task-description"
          className={`form-textarea ${errors.description ? 'error' : ''}`}
          value={values.description}
          onChange={handleFieldChange('description')}
          placeholder="Add context, acceptance criteria, or key notes for this task..."
          maxLength={MAX_DESCRIPTION}
        />
        {errors.description && (
          <div className="form-error">
            <AlertCircle size={13} aria-hidden="true" />
            {errors.description}
          </div>
        )}
      </div>

      <div className="form-group">
        <span className="form-label">Priority</span>
        <div className="pill-selector" role="radiogroup" aria-label="Task priority">
          {PRIORITIES.map((level) => {
            const isSelected = values.priority === level;
            const selectedClass = isSelected ? `selected-${level.toLowerCase()}` : '';
            return (
              <button
                key={level}
                type="button"
                role="radio"
                aria-checked={isSelected}
                className={`pill-option ${selectedClass}`}
                onClick={() => setValues((prev) => ({ ...prev, priority: level }))}
              >
                <Flag size={14} aria-hidden="true" />
                {level}
              </button>
            );
          })}
        </div>
        {errors.priority && (
          <div className="form-error">
            <AlertCircle size={13} aria-hidden="true" />
            {errors.priority}
          </div>
        )}
      </div>

      <div className="form-row-2">
        <div className="form-group">
          <label htmlFor="task-status" className="form-label">
            Status
          </label>
          <select
            id="task-status"
            className={`form-select ${errors.status ? 'error' : ''}`}
            value={values.status}
            onChange={handleFieldChange('status')}
          >
            {STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
          {errors.status && (
            <div className="form-error">
              <AlertCircle size={13} aria-hidden="true" />
              {errors.status}
            </div>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="task-category" className="form-label">
            Category
          </label>
          <select
            id="task-category"
            className={`form-select ${errors.category ? 'error' : ''}`}
            value={values.category}
            onChange={handleFieldChange('category')}
          >
            {categoryOptions.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          {errors.category && (
            <div className="form-error">
              <AlertCircle size={13} aria-hidden="true" />
              {errors.category}
            </div>
          )}
        </div>
      </div>

      <div className="form-group">
        <label htmlFor="task-due-date" className="form-label">
          Due Date <span style={{ fontWeight: 400, color: 'var(--text-muted)' }}>(optional)</span>
        </label>
        <input
          id="task-due-date"
          type="date"
          className={`form-input ${errors.dueDate ? 'error' : ''}`}
          value={values.dueDate}
          onChange={handleFieldChange('dueDate')}
        />
        {errors.dueDate ? (
          <div className="form-error">
            <AlertCircle size={13} aria-hidden="true" />
            {errors.dueDate}
          </div>
        ) : (
          <span className="form-hint">
            Incomplete tasks automatically become flagged as Overdue after their due date passes.
          </span>
        )}
      </div>

      <div className="form-actions">
        <button
          type="button"
          className="btn btn-secondary"
          onClick={onCancel}
          disabled={isSubmitting}
        >
          Cancel
        </button>
        <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <span
                className="spinner sm"
                style={{ borderTopColor: '#fff', borderColor: 'rgba(255,255,255,0.35)' }}
              />
              Saving...
            </>
          ) : (
            <>
              <Save size={15} aria-hidden="true" />
              {submitLabel}
            </>
          )}
        </button>
      </div>
    </form>
  );
}
