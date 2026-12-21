export const PRIORITIES = ['Low', 'Medium', 'High'];

export const STATUSES = ['Pending', 'In Progress', 'Completed'];

export const STATUS_FILTER_OPTIONS = [
  'Pending',
  'In Progress',
  'Completed',
  'Overdue',
];

export const CATEGORIES = [
  'Personal',
  'Work',
  'Development',
  'Study',
  'Other',
];

export const DUE_DATE_FILTERS = [
  { value: '', label: 'Any due date' },
  { value: 'overdue', label: 'Overdue' },
  { value: 'today', label: 'Due today' },
  { value: 'week', label: 'Next 7 days' },
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'none', label: 'No due date' },
];

export const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'due_asc', label: 'Due date (soonest)' },
  { value: 'due_desc', label: 'Due date (latest)' },
];

export const DEFAULT_FILTERS = {
  search: '',
  status: '',
  priority: '',
  category: '',
  dueDate: '',
  sort: 'newest',
};
