const { body, query } = require('express-validator');
const { PRIORITY_VALUES, STATUS_VALUES } = require('../models/Task');

/**
 * Validates an optional dueDate input string or null.
 * Rejects malformed or impossible calendar dates (e.g., "not-a-date", "2025-02-30").
 */
function isValidOptionalDate(value) {
  if (value === null || value === '' || value === undefined) {
    return true;
  }
  if (typeof value !== 'string' && !(value instanceof Date)) {
    throw new Error('Due date must be a valid ISO date string');
  }
  const str = String(value).trim();
  if (!str) return true;

  // Enforce YYYY-MM-DD calendar check when date-only format is provided
  const dateOnlyMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str);
  if (dateOnlyMatch) {
    const year = Number(dateOnlyMatch[1]);
    const month = Number(dateOnlyMatch[2]);
    const day = Number(dateOnlyMatch[3]);
    const parsed = new Date(Date.UTC(year, month - 1, day));
    if (
      parsed.getUTCFullYear() !== year ||
      parsed.getUTCMonth() !== month - 1 ||
      parsed.getUTCDate() !== day
    ) {
      throw new Error('Due date is not a valid calendar date');
    }
    return true;
  }

  const parsed = new Date(str);
  if (Number.isNaN(parsed.getTime())) {
    throw new Error('Due date must be a valid date');
  }
  return true;
}

const createTaskRules = [
  body('title')
    .exists({ values: 'undefined' })
    .withMessage('Task title is required')
    .isString()
    .withMessage('Task title must be a string')
    .trim()
    .notEmpty()
    .withMessage('Task title cannot be empty')
    .isLength({ max: 120 })
    .withMessage('Task title cannot exceed 120 characters'),
  body('description')
    .optional({ values: 'undefined' })
    .isString()
    .withMessage('Description must be a string')
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Description cannot exceed 2000 characters'),
  body('priority')
    .optional({ values: 'undefined' })
    .isIn(PRIORITY_VALUES)
    .withMessage(`Priority must be one of: ${PRIORITY_VALUES.join(', ')}`),
  body('status')
    .optional({ values: 'undefined' })
    .isIn(STATUS_VALUES)
    .withMessage(`Status must be one of: ${STATUS_VALUES.join(', ')}`),
  body('category')
    .optional({ values: 'undefined' })
    .isString()
    .withMessage('Category must be a string')
    .trim()
    .notEmpty()
    .withMessage('Category cannot be empty')
    .isLength({ max: 50 })
    .withMessage('Category cannot exceed 50 characters'),
  body('dueDate').optional({ values: 'undefined' }).custom(isValidOptionalDate),
];

const updateTaskRules = [
  body()
    .custom((value) => value && typeof value === 'object' && Object.keys(value).length > 0)
    .withMessage('At least one field must be provided to update the task'),
  body('title')
    .optional({ values: 'undefined' })
    .isString()
    .withMessage('Task title must be a string')
    .trim()
    .notEmpty()
    .withMessage('Task title cannot be empty')
    .isLength({ max: 120 })
    .withMessage('Task title cannot exceed 120 characters'),
  body('description')
    .optional({ values: 'undefined' })
    .isString()
    .withMessage('Description must be a string')
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Description cannot exceed 2000 characters'),
  body('priority')
    .optional({ values: 'undefined' })
    .isIn(PRIORITY_VALUES)
    .withMessage(`Priority must be one of: ${PRIORITY_VALUES.join(', ')}`),
  body('status')
    .optional({ values: 'undefined' })
    .isIn(STATUS_VALUES)
    .withMessage(`Status must be one of: ${STATUS_VALUES.join(', ')}`),
  body('category')
    .optional({ values: 'undefined' })
    .isString()
    .withMessage('Category must be a string')
    .trim()
    .notEmpty()
    .withMessage('Category cannot be empty')
    .isLength({ max: 50 })
    .withMessage('Category cannot exceed 50 characters'),
  body('dueDate').optional({ values: 'undefined' }).custom(isValidOptionalDate),
];

const updateStatusRules = [
  body('status')
    .exists({ values: 'undefined' })
    .withMessage('Status is required')
    .isIn(STATUS_VALUES)
    .withMessage(`Status must be one of: ${STATUS_VALUES.join(', ')}`),
];

const listTasksQueryRules = [
  query('search').optional().isString().isLength({ max: 120 }),
  query('status')
    .optional({ checkFalsy: true })
    .isIn([...STATUS_VALUES, 'Overdue'])
    .withMessage('Invalid status filter value'),
  query('priority')
    .optional({ checkFalsy: true })
    .isIn(PRIORITY_VALUES)
    .withMessage('Invalid priority filter value'),
  query('category').optional({ checkFalsy: true }).isString().trim().isLength({ max: 50 }),
  query('dueDate')
    .optional({ checkFalsy: true })
    .isString()
    .trim()
    .isLength({ max: 30 }),
  query('sort')
    .optional({ checkFalsy: true })
    .isIn(['newest', 'oldest', 'due_asc', 'due_desc'])
    .withMessage('Invalid sort option'),
];

module.exports = {
  createTaskRules,
  updateTaskRules,
  updateStatusRules,
  listTasksQueryRules,
};
