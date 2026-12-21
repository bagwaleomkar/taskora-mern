/**
 * Converts a stored ISO date string into YYYY-MM-DD format for <input type="date">.
 */
export function toDateInputValue(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(0, 10);
}

/**
 * Formats a date string into a readable short label (e.g., "Dec 24, 2026").
 * Date-only UTC timestamps are rendered in UTC so timezone offsets never shift the calendar day.
 */
export function formatDate(isoString, fallback = 'No due date') {
  if (!isoString) return fallback;
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return fallback;
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

/**
 * Formats a full date + time timestamp (e.g., "Dec 24, 2026 at 10:15 AM").
 */
export function formatDateTime(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

/**
 * Dynamically checks whether a task is overdue on the client
 * (consistent with server-side UTC start-of-day cutoff).
 */
export function isTaskOverdue(task) {
  if (!task) return false;
  if (typeof task.isOverdue === 'boolean') return task.isOverdue;
  if (task.status === 'Completed' || !task.dueDate) return false;

  const now = new Date();
  const startOfTodayUtc = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate()
  );
  return new Date(task.dueDate).getTime() < startOfTodayUtc;
}

/**
 * Returns a human-friendly relative deadline label and tone.
 */
export function getDeadlineMeta(task) {
  if (!task?.dueDate) {
    return { label: 'No due date', tone: 'muted' };
  }

  const due = new Date(task.dueDate);
  if (Number.isNaN(due.getTime())) {
    return { label: 'No due date', tone: 'muted' };
  }

  if (task.status === 'Completed') {
    return { label: formatDate(task.dueDate), tone: 'completed' };
  }

  const now = new Date();
  const startOfTodayUtc = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate()
  );
  const dueUtc = Date.UTC(
    due.getUTCFullYear(),
    due.getUTCMonth(),
    due.getUTCDate()
  );
  const diffDays = Math.round((dueUtc - startOfTodayUtc) / (24 * 60 * 60 * 1000));

  if (diffDays < 0) {
    const daysLate = Math.abs(diffDays);
    return {
      label: `Overdue by ${daysLate}d`,
      tone: 'danger',
    };
  }
  if (diffDays === 0) {
    return { label: 'Due today', tone: 'warning' };
  }
  if (diffDays === 1) {
    return { label: 'Due tomorrow', tone: 'warning' };
  }
  if (diffDays <= 7) {
    return { label: `In ${diffDays} days`, tone: 'info' };
  }
  return { label: `In ${diffDays} days`, tone: 'default' };
}
