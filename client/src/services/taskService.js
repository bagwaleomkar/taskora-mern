import api from './api';

/**
 * Checks API and MongoDB connectivity health.
 */
export async function checkHealth() {
  const response = await api.get('/health');
  return response.data;
}

/**
 * Fetches all tasks matching the provided search, filter, and sort parameters.
 */
export async function getTasks(params = {}) {
  const cleanParams = Object.entries(params).reduce((acc, [key, value]) => {
    if (value !== '' && value !== null && value !== undefined) {
      acc[key] = value;
    }
    return acc;
  }, {});

  const response = await api.get('/tasks', { params: cleanParams });
  return response.data;
}

/**
 * Fetches live dashboard analytics and productivity statistics from MongoDB.
 */
export async function getTaskStats() {
  const response = await api.get('/tasks/stats');
  return response.data;
}

/**
 * Fetches a single task by ID.
 */
export async function getTaskById(id) {
  const response = await api.get(`/tasks/${id}`);
  return response.data;
}

/**
 * Creates a new task in MongoDB.
 */
export async function createTask(payload) {
  const response = await api.post('/tasks', payload);
  return response.data;
}

/**
 * Updates an existing task by ID.
 */
export async function updateTask(id, payload) {
  const response = await api.put(`/tasks/${id}`, payload);
  return response.data;
}

/**
 * Updates only the status of a task.
 */
export async function updateTaskStatus(id, status) {
  const response = await api.patch(`/tasks/${id}/status`, { status });
  return response.data;
}

/**
 * Permanently deletes a task by ID.
 */
export async function deleteTask(id) {
  const response = await api.delete(`/tasks/${id}`);
  return response.data;
}
