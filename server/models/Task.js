const mongoose = require('mongoose');
const { isTaskOverdue } = require('../utils/taskHelpers');

const PRIORITY_VALUES = ['Low', 'Medium', 'High'];
const STATUS_VALUES = ['Pending', 'In Progress', 'Completed'];
const DEFAULT_CATEGORIES = ['Personal', 'Work', 'Development', 'Study', 'Other'];

const taskSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Task owner is required'],
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Task title is required'],
      trim: true,
      minlength: [1, 'Task title cannot be empty'],
      maxlength: [120, 'Task title cannot exceed 120 characters'],
    },
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },
    priority: {
      type: String,
      enum: {
        values: PRIORITY_VALUES,
        message: 'Priority must be Low, Medium, or High',
      },
      default: 'Medium',
    },
    status: {
      type: String,
      enum: {
        values: STATUS_VALUES,
        message: 'Status must be Pending, In Progress, or Completed',
      },
      default: 'Pending',
    },
    category: {
      type: String,
      default: 'Other',
      trim: true,
      minlength: [1, 'Category cannot be empty'],
      maxlength: [50, 'Category cannot exceed 50 characters'],
    },
    dueDate: {
      type: Date,
      default: null,
    },
  },
  {
    collection: 'tasks',
    timestamps: true,
    versionKey: false,
    toJSON: {
      virtuals: true,
      transform: (_doc, ret) => {
        ret.id = String(ret._id);
        ret.isOverdue = isTaskOverdue(ret);
        return ret;
      },
    },
    toObject: {
      virtuals: true,
    },
  }
);

taskSchema.virtual('isOverdue').get(function computeOverdue() {
  return isTaskOverdue(this);
});

// Indexes scoped by owner for fast multi-user queries, filters, and sorting
taskSchema.index({ owner: 1, createdAt: -1 });
taskSchema.index({ owner: 1, status: 1 });
taskSchema.index({ owner: 1, status: 1, dueDate: 1 });
taskSchema.index({ owner: 1, priority: 1 });
taskSchema.index({ owner: 1, category: 1 });
taskSchema.index({ dueDate: 1 });

const Task = mongoose.model('Task', taskSchema);

module.exports = {
  Task,
  PRIORITY_VALUES,
  STATUS_VALUES,
  DEFAULT_CATEGORIES,
};
