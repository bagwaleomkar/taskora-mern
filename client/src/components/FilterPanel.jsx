import { RotateCcw } from 'lucide-react';
import {
  CATEGORIES,
  DUE_DATE_FILTERS,
  PRIORITIES,
  SORT_OPTIONS,
  STATUS_FILTER_OPTIONS,
} from '../utils/constants';

export default function FilterPanel({
  filters,
  onChange,
  onClear,
  hasActiveFilters,
  resultCount,
}) {
  const handleSelect = (key) => (e) => {
    onChange({ ...filters, [key]: e.target.value });
  };

  return (
    <>
      <div className="filter-grid">
        <div className="filter-field">
          <label htmlFor="filter-status" className="filter-label">
            Status
          </label>
          <select
            id="filter-status"
            className="filter-select"
            value={filters.status}
            onChange={handleSelect('status')}
          >
            <option value="">All statuses</option>
            {STATUS_FILTER_OPTIONS.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-field">
          <label htmlFor="filter-priority" className="filter-label">
            Priority
          </label>
          <select
            id="filter-priority"
            className="filter-select"
            value={filters.priority}
            onChange={handleSelect('priority')}
          >
            <option value="">All priorities</option>
            {PRIORITIES.map((priority) => (
              <option key={priority} value={priority}>
                {priority}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-field">
          <label htmlFor="filter-category" className="filter-label">
            Category
          </label>
          <select
            id="filter-category"
            className="filter-select"
            value={filters.category}
            onChange={handleSelect('category')}
          >
            <option value="">All categories</option>
            {CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-field">
          <label htmlFor="filter-due" className="filter-label">
            Due date
          </label>
          <select
            id="filter-due"
            className="filter-select"
            value={filters.dueDate}
            onChange={handleSelect('dueDate')}
          >
            {DUE_DATE_FILTERS.map((opt) => (
              <option key={opt.value || 'all'} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-field">
          <label htmlFor="filter-sort" className="filter-label">
            Sort by
          </label>
          <select
            id="filter-sort"
            className="filter-select"
            value={filters.sort}
            onChange={handleSelect('sort')}
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          className="btn btn-secondary btn-sm"
          style={{ height: 35 }}
          onClick={onClear}
          disabled={!hasActiveFilters}
          title="Clear all active filters"
        >
          <RotateCcw size={14} aria-hidden="true" />
          Clear
        </button>
      </div>

      <div className="active-filter-meta">
        <span className="tabular-nums">
          Showing <strong>{resultCount}</strong> {resultCount === 1 ? 'task' : 'tasks'}
          {hasActiveFilters ? ' matching active filters' : ''}
        </span>
      </div>
    </>
  );
}
