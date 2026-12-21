import { useEffect } from 'react';
import { Trash2 } from 'lucide-react';

export default function DeleteConfirmationModal({
  isOpen,
  taskTitle,
  isDeleting = false,
  onConfirm,
  onCancel,
}) {
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !isDeleting) {
        onCancel();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isDeleting, onCancel]);

  if (!isOpen) return null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isDeleting) onCancel();
      }}
    >
      <div className="modal-dialog">
        <div className="modal-body">
          <div className="modal-icon">
            <Trash2 size={20} aria-hidden="true" />
          </div>
          <div>
            <h2 id="delete-modal-title" className="modal-title">
              Delete task?
            </h2>
            <p className="modal-text">
              Are you sure you want to permanently delete{' '}
              <strong>&ldquo;{taskTitle}&rdquo;</strong>? This action cannot be undone
              and will update your dashboard statistics immediately.
            </p>
          </div>
        </div>
        <div className="modal-footer">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onCancel}
            disabled={isDeleting}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-danger"
            onClick={onConfirm}
            disabled={isDeleting}
          >
            {isDeleting ? (
              <>
                <span className="spinner sm" style={{ borderTopColor: '#fff', borderColor: 'rgba(255,255,255,0.35)' }} />
                Deleting...
              </>
            ) : (
              'Delete Task'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
