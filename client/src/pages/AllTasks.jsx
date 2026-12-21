import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { LayoutGrid, List, Plus, SearchX } from 'lucide-react';
import { DEFAULT_FILTERS } from '../utils/constants';
import { useDebounce } from '../hooks/useDebounce';
import { useTasks } from '../hooks/useTasks';
import { useToast } from '../hooks/useToast';
import { deleteTask, updateTaskStatus } from '../services/taskService';
import SearchBar from '../components/SearchBar';
import FilterPanel from '../components/FilterPanel';
import TaskTable from '../components/TaskTable';
import TaskCard from '../components/TaskCard';
import DeleteConfirmationModal from '../components/DeleteConfirmationModal';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';
import EmptyState from '../components/EmptyState';

function readFiltersFromParams(searchParams) {
  return {
    search: searchParams.get('search') || '',
    status: searchParams.get('status') || '',
    priority: searchParams.get('priority') || '',
    category: searchParams.get('category') || '',
    dueDate: searchParams.get('dueDate') || '',
    sort: searchParams.get('sort') || 'newest',
  };
}

export default function AllTasks() {
  const [searchParams, setSearchParams] = useSearchParams();
  const toast = useToast();

  const [viewMode, setViewMode] = useState('table');
  const [searchInput, setSearchInput] = useState(
    () => searchParams.get('search') || ''
  );
  const [filters, setFilters] = useState(() => readFiltersFromParams(searchParams));
  const [updatingId, setUpdatingId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const debouncedSearch = useDebounce(searchInput, 280);

  // Sync incoming URL query changes (e.g., sidebar Quick Views or Navbar search)
  useEffect(() => {
    const fromUrl = readFiltersFromParams(searchParams);
    setFilters(fromUrl);
    setSearchInput(fromUrl.search);
  }, [searchParams]);

  // Keep search filter synchronized after debounce
  const effectiveFilters = useMemo(
    () => ({ ...filters, search: debouncedSearch }),
    [filters, debouncedSearch]
  );

  const { tasks, loading, error, refetch } = useTasks(effectiveFilters);

  const hasActiveFilters = Boolean(
    debouncedSearch ||
      filters.status ||
      filters.priority ||
      filters.category ||
      filters.dueDate ||
      filters.sort !== 'newest'
  );

  const syncUrlParams = (nextFilters) => {
    const params = new URLSearchParams();
    Object.entries(nextFilters).forEach(([key, value]) => {
      if (value && !(key === 'sort' && value === 'newest')) {
        params.set(key, value);
      }
    });
    setSearchParams(params, { replace: true });
  };

  const handleFiltersChange = (next) => {
    const merged = { ...next, search: searchInput };
    setFilters(merged);
    syncUrlParams(merged);
  };

  const handleClearFilters = () => {
    setSearchInput('');
    setFilters(DEFAULT_FILTERS);
    setSearchParams({}, { replace: true });
  };

  const handleStatusChange = async (taskId, nextStatus) => {
    setUpdatingId(taskId);
    try {
      await updateTaskStatus(taskId, nextStatus);
      toast.success(`Task moved to ${nextStatus}.`);
      await refetch();
    } catch (err) {
      toast.error(err.message || 'Failed to update task status.');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const taskId = deleteTarget.id || deleteTarget._id;
    setIsDeleting(true);

    try {
      await deleteTask(taskId);
      toast.success('Task deleted successfully.');
      setDeleteTarget(null);
      await refetch();
    } catch (err) {
      toast.error(err.message || 'Failed to delete task.');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">All Tasks</h1>
          <p className="page-description">
            Organize, filter, update status, and monitor all tasks saved in MongoDB.
          </p>
        </div>
        <div className="page-actions">
          <Link to="/tasks/new" className="btn btn-primary">
            <Plus size={16} aria-hidden="true" />
            Create Task
          </Link>
        </div>
      </div>

      {/* Search, View Switcher, and Filters */}
      <div className="card toolbar-card">
        <div className="toolbar-top">
          <SearchBar value={searchInput} onChange={setSearchInput} />
          <div className="view-toggle" role="group" aria-label="Task view mode">
            <button
              type="button"
              className={`view-toggle-btn ${viewMode === 'table' ? 'active' : ''}`}
              onClick={() => setViewMode('table')}
              aria-pressed={viewMode === 'table'}
            >
              <List size={15} aria-hidden="true" />
              Table
            </button>
            <button
              type="button"
              className={`view-toggle-btn ${viewMode === 'cards' ? 'active' : ''}`}
              onClick={() => setViewMode('cards')}
              aria-pressed={viewMode === 'cards'}
            >
              <LayoutGrid size={15} aria-hidden="true" />
              Cards
            </button>
          </div>
        </div>

        <FilterPanel
          filters={filters}
          onChange={handleFiltersChange}
          onClear={handleClearFilters}
          hasActiveFilters={hasActiveFilters}
          resultCount={tasks.length}
        />
      </div>

      {error && (
        <ErrorMessage
          title="Could not load tasks"
          message={error}
          onRetry={refetch}
        />
      )}

      {loading ? (
        <div className="card">
          <LoadingSpinner label="Fetching tasks from MongoDB..." />
        </div>
      ) : !error && tasks.length === 0 ? (
        <div className="card">
          {hasActiveFilters ? (
            <EmptyState
              icon={SearchX}
              title="No matching tasks"
              description="Try adjusting your search keywords or clearing one or more active filters."
              action={
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={handleClearFilters}
                >
                  Clear all filters
                </button>
              }
            />
          ) : (
            <EmptyState
              title="No tasks yet"
              description="Create your first task to start organizing your projects and tracking completion."
              action={
                <Link to="/tasks/new" className="btn btn-primary">
                  <Plus size={16} aria-hidden="true" />
                  Create Task
                </Link>
              }
            />
          )}
        </div>
      ) : (
        !error &&
        (viewMode === 'table' ? (
          <TaskTable
            tasks={tasks}
            onStatusChange={handleStatusChange}
            onDeleteRequest={setDeleteTarget}
            updatingId={updatingId}
          />
        ) : (
          <div className="task-cards-grid">
            {tasks.map((task) => (
              <TaskCard
                key={task.id || task._id}
                task={task}
                onStatusChange={handleStatusChange}
                onDeleteRequest={setDeleteTarget}
                updatingId={updatingId}
              />
            ))}
          </div>
        ))
      )}

      <DeleteConfirmationModal
        isOpen={Boolean(deleteTarget)}
        taskTitle={deleteTarget?.title || ''}
        isDeleting={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
