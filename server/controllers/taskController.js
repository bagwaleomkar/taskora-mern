const mongoose = require('mongoose');
const { Task, PRIORITY_VALUES } = require('../models/Task');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const {
  getStartOfTodayUTC,
  getStartOfDayUTC,
  getEndOfDayUTC,
  escapeRegex,
  serializeTask,
} = require('../utils/taskHelpers');

/**
 * Normalizes an incoming dueDate field into a Date object or null.
 */
function parseDueDateInput(value) {
  if (value === null || value === '' || value === undefined) {
    return null;
  }
  const str = String(value).trim();
  if (!str) return null;

  const dateOnlyMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str);
  if (dateOnlyMatch) {
    return new Date(
      Date.UTC(
        Number(dateOnlyMatch[1]),
        Number(dateOnlyMatch[2]) - 1,
        Number(dateOnlyMatch[3])
      )
    );
  }
  return new Date(str);
}

/**
 * Builds the MongoDB filter object strictly scoped to the authenticated user.
 */
function buildTaskFilter(queryParams, ownerId) {
  const ownerObjectId = new mongoose.Types.ObjectId(ownerId);
  const conditions = [{ owner: ownerObjectId }];
  const startOfToday = getStartOfTodayUTC();
  const endOfToday = getEndOfDayUTC(startOfToday);

  // Search by title or description
  if (queryParams.search && queryParams.search.trim()) {
    const safePattern = new RegExp(escapeRegex(queryParams.search.trim()), 'i');
    conditions.push({
      $or: [{ title: safePattern }, { description: safePattern }],
    });
  }

  // Filter by status (supports dynamic "Overdue" virtual status)
  if (queryParams.status) {
    if (queryParams.status === 'Overdue') {
      conditions.push({
        status: { $ne: 'Completed' },
        dueDate: { $ne: null, $lt: startOfToday },
      });
    } else {
      conditions.push({ status: queryParams.status });
    }
  }

  // Filter by priority
  if (queryParams.priority) {
    conditions.push({ priority: queryParams.priority });
  }

  // Filter by category (case-insensitive exact match)
  if (queryParams.category && queryParams.category.trim()) {
    conditions.push({
      category: new RegExp(`^${escapeRegex(queryParams.category.trim())}$`, 'i'),
    });
  }

  // Filter by due date preset or explicit YYYY-MM-DD date
  if (queryParams.dueDate && queryParams.dueDate.trim()) {
    const dueFilter = queryParams.dueDate.trim().toLowerCase();

    if (dueFilter === 'today') {
      conditions.push({ dueDate: { $gte: startOfToday, $lte: endOfToday } });
    } else if (dueFilter === 'week') {
      const endOfWeek = new Date(startOfToday);
      endOfWeek.setUTCDate(endOfWeek.getUTCDate() + 7);
      conditions.push({
        dueDate: { $gte: startOfToday, $lte: getEndOfDayUTC(endOfWeek) },
      });
    } else if (dueFilter === 'overdue') {
      conditions.push({
        status: { $ne: 'Completed' },
        dueDate: { $ne: null, $lt: startOfToday },
      });
    } else if (dueFilter === 'upcoming') {
      conditions.push({
        status: { $ne: 'Completed' },
        dueDate: { $gte: startOfToday },
      });
    } else if (dueFilter === 'none') {
      conditions.push({
        $or: [{ dueDate: null }, { dueDate: { $exists: false } }],
      });
    } else if (/^\d{4}-\d{2}-\d{2}$/.test(dueFilter)) {
      const [year, month, day] = dueFilter.split('-').map(Number);
      const targetStart = new Date(Date.UTC(year, month - 1, day));
      if (
        targetStart.getUTCFullYear() !== year ||
        targetStart.getUTCMonth() !== month - 1 ||
        targetStart.getUTCDate() !== day
      ) {
        throw new ApiError(400, 'Invalid dueDate filter calendar date');
      }
      const targetEnd = getEndOfDayUTC(targetStart);
      conditions.push({ dueDate: { $gte: targetStart, $lte: targetEnd } });
    } else {
      throw new ApiError(
        400,
        'dueDate filter must be today, week, overdue, upcoming, none, or YYYY-MM-DD'
      );
    }
  }

  return { $and: conditions };
}

/**
 * @desc   Get all tasks belonging to the authenticated user
 * @route  GET /api/tasks
 */
const getTasks = asyncHandler(async (req, res) => {
  const filter = buildTaskFilter(req.query, req.user.id);
  const sortKey = req.query.sort || 'newest';

  let tasks;

  if (sortKey === 'due_asc' || sortKey === 'due_desc') {
    const dueDirection = sortKey === 'due_asc' ? 1 : -1;
    // Place tasks with an assigned dueDate ahead of undated tasks for predictable sorting
    const docs = await Task.aggregate([
      { $match: filter },
      {
        $addFields: {
          hasDueDateRank: {
            $cond: [{ $ifNull: ['$dueDate', false] }, 0, 1],
          },
        },
      },
      { $sort: { hasDueDateRank: 1, dueDate: dueDirection, createdAt: -1 } },
      { $project: { hasDueDateRank: 0 } },
    ]);
    tasks = docs.map(serializeTask);
  } else {
    const sortSpec = sortKey === 'oldest' ? { createdAt: 1 } : { createdAt: -1 };
    const docs = await Task.find(filter).sort(sortSpec);
    tasks = docs.map((doc) => doc.toJSON());
  }

  res.status(200).json({
    success: true,
    message: 'Tasks retrieved successfully',
    data: tasks,
    meta: {
      total: tasks.length,
      sort: sortKey,
    },
  });
});

/**
 * @desc   Get real-time dashboard analytics scoped strictly to the authenticated user
 * @route  GET /api/tasks/stats
 */
const getTaskStats = asyncHandler(async (req, res) => {
  const ownerObjectId = new mongoose.Types.ObjectId(req.user.id);
  const ownerMatch = { owner: ownerObjectId };
  const startOfToday = getStartOfTodayUTC();
  const sevenDaysAgo = getStartOfDayUTC(new Date(Date.now() - 6 * 24 * 60 * 60 * 1000));

  const [
    total,
    completed,
    pending,
    inProgress,
    overdue,
    completedThisWeek,
    priorityAgg,
    categoryAgg,
    recentDocs,
    upcomingDocs,
  ] = await Promise.all([
    Task.countDocuments(ownerMatch),
    Task.countDocuments({ ...ownerMatch, status: 'Completed' }),
    Task.countDocuments({ ...ownerMatch, status: 'Pending' }),
    Task.countDocuments({ ...ownerMatch, status: 'In Progress' }),
    Task.countDocuments({
      ...ownerMatch,
      status: { $ne: 'Completed' },
      dueDate: { $ne: null, $lt: startOfToday },
    }),
    Task.countDocuments({
      ...ownerMatch,
      status: 'Completed',
      updatedAt: { $gte: sevenDaysAgo },
    }),
    Task.aggregate([
      { $match: ownerMatch },
      { $group: { _id: '$priority', count: { $sum: 1 } } },
    ]),
    Task.aggregate([
      { $match: ownerMatch },
      {
        $group: {
          _id: '$category',
          count: { $sum: 1 },
          completed: {
            $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] },
          },
        },
      },
      { $sort: { count: -1, _id: 1 } },
    ]),
    Task.find(ownerMatch).sort({ createdAt: -1 }).limit(5),
    Task.find({
      ...ownerMatch,
      status: { $ne: 'Completed' },
      dueDate: { $ne: null },
    })
      .sort({ dueDate: 1, priority: -1 })
      .limit(5),
  ]);

  const byPriority = PRIORITY_VALUES.reduce((acc, level) => {
    acc[level] = 0;
    return acc;
  }, {});
  for (const item of priorityAgg) {
    if (item._id in byPriority) {
      byPriority[item._id] = item.count;
    }
  }

  const byCategory = categoryAgg.map((item) => ({
    category: item._id || 'Other',
    count: item.count,
    completed: item.completed,
  }));

  const completionPercentage =
    total === 0 ? 0 : Math.round((completed / total) * 100);

  res.status(200).json({
    success: true,
    message: 'Task statistics retrieved successfully',
    data: {
      total,
      completed,
      pending,
      inProgress,
      overdue,
      completionPercentage,
      completedThisWeek,
      byPriority,
      byCategory,
      recentTasks: recentDocs.map((doc) => doc.toJSON()),
      upcomingDeadlines: upcomingDocs.map((doc) => doc.toJSON()),
    },
  });
});

/**
 * @desc   Get a single task owned by the authenticated user
 * @route  GET /api/tasks/:id
 */
const getTaskById = asyncHandler(async (req, res) => {
  const task = await Task.findOne({ _id: req.params.id, owner: req.user.id });

  if (!task) {
    throw new ApiError(404, 'Task not found');
  }

  res.status(200).json({
    success: true,
    message: 'Task retrieved successfully',
    data: task.toJSON(),
  });
});

/**
 * @desc   Create a new task owned by the authenticated user (never trusts body.owner)
 * @route  POST /api/tasks
 */
const createTask = asyncHandler(async (req, res) => {
  const payload = {
    owner: req.user.id,
    title: req.body.title,
    description: req.body.description ?? '',
    priority: req.body.priority ?? 'Medium',
    status: req.body.status ?? 'Pending',
    category: req.body.category ?? 'Other',
    dueDate: parseDueDateInput(req.body.dueDate),
  };

  const task = await Task.create(payload);

  res.status(201).json({
    success: true,
    message: 'Task created successfully',
    data: task.toJSON(),
  });
});

/**
 * @desc   Update an existing task owned by the authenticated user
 * @route  PUT /api/tasks/:id
 */
const updateTask = asyncHandler(async (req, res) => {
  const allowedFields = ['title', 'description', 'priority', 'status', 'category', 'dueDate'];
  const updates = {};

  for (const field of allowedFields) {
    if (Object.prototype.hasOwnProperty.call(req.body, field)) {
      updates[field] =
        field === 'dueDate' ? parseDueDateInput(req.body.dueDate) : req.body[field];
    }
  }

  const task = await Task.findOneAndUpdate(
    { _id: req.params.id, owner: req.user.id },
    { $set: updates },
    { new: true, runValidators: true }
  );

  if (!task) {
    throw new ApiError(404, 'Task not found');
  }

  res.status(200).json({
    success: true,
    message: 'Task updated successfully',
    data: task.toJSON(),
  });
});

/**
 * @desc   Update only the status of a task owned by the authenticated user
 * @route  PATCH /api/tasks/:id/status
 */
const updateTaskStatus = asyncHandler(async (req, res) => {
  const task = await Task.findOneAndUpdate(
    { _id: req.params.id, owner: req.user.id },
    { $set: { status: req.body.status } },
    { new: true, runValidators: true }
  );

  if (!task) {
    throw new ApiError(404, 'Task not found');
  }

  res.status(200).json({
    success: true,
    message: 'Task status updated successfully',
    data: task.toJSON(),
  });
});

/**
 * @desc   Delete a task permanently if owned by the authenticated user
 * @route  DELETE /api/tasks/:id
 */
const deleteTask = asyncHandler(async (req, res) => {
  const task = await Task.findOneAndDelete({
    _id: req.params.id,
    owner: req.user.id,
  });

  if (!task) {
    throw new ApiError(404, 'Task not found');
  }

  res.status(200).json({
    success: true,
    message: 'Task deleted successfully',
    data: task.toJSON(),
  });
});

module.exports = {
  getTasks,
  getTaskStats,
  getTaskById,
  createTask,
  updateTask,
  updateTaskStatus,
  deleteTask,
};
