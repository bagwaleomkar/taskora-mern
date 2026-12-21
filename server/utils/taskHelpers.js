/**
 * Returns a Date set to 00:00:00.000 UTC for the current calendar day.
 * Tasks with a dueDate strictly earlier than this cutoff (and not Completed)
 * are dynamically treated as overdue so a task due today remains active all day.
 */
function getStartOfTodayUTC() {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

/**
 * Returns a Date set to 23:59:59.999 UTC for the given date (or today if omitted).
 */
function getEndOfDayUTC(date = new Date()) {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), 23, 59, 59, 999)
  );
}

/**
 * Returns a Date set to 00:00:00.000 UTC for a YYYY-MM-DD string or Date instance.
 */
function getStartOfDayUTC(date) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

/**
 * Determines whether a task object is dynamically overdue.
 */
function isTaskOverdue(task) {
  if (!task || task.status === 'Completed' || !task.dueDate) {
    return false;
  }
  const due = new Date(task.dueDate);
  return due < getStartOfTodayUTC();
}

/**
 * Escapes special regular expression characters to prevent ReDoS on user search input.
 */
function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Formats a task document or lean object with its normalized id and dynamic isOverdue flag.
 */
function serializeTask(task) {
  if (!task) return null;
  const plain = typeof task.toObject === 'function' ? task.toObject() : { ...task };
  plain.id = plain._id ? String(plain._id) : plain.id;
  plain.isOverdue = isTaskOverdue(plain);
  return plain;
}

module.exports = {
  getStartOfTodayUTC,
  getStartOfDayUTC,
  getEndOfDayUTC,
  isTaskOverdue,
  escapeRegex,
  serializeTask,
};
