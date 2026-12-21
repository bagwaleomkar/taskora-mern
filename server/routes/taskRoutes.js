const express = require('express');
const {
  getTasks,
  getTaskStats,
  getTaskById,
  createTask,
  updateTask,
  updateTaskStatus,
  deleteTask,
} = require('../controllers/taskController');
const validateObjectId = require('../middleware/validateObjectId');
const validateRequest = require('../middleware/validateRequest');
const { protect } = require('../middleware/authMiddleware');
const {
  createTaskRules,
  updateTaskRules,
  updateStatusRules,
  listTasksQueryRules,
} = require('../middleware/taskValidation');

const router = express.Router();

// Every task endpoint requires a valid JWT access token and enforces owner isolation
router.use(protect);

// Register /stats BEFORE /:id so Express never parses "stats" as an ObjectId
router.get('/stats', getTaskStats);

router
  .route('/')
  .get(listTasksQueryRules, validateRequest, getTasks)
  .post(createTaskRules, validateRequest, createTask);

router
  .route('/:id')
  .get(validateObjectId, getTaskById)
  .put(validateObjectId, updateTaskRules, validateRequest, updateTask)
  .delete(validateObjectId, deleteTask);

router.patch(
  '/:id/status',
  validateObjectId,
  updateStatusRules,
  validateRequest,
  updateTaskStatus
);

module.exports = router;
