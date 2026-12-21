import { useCallback, useEffect, useState } from 'react';
import { getTasks } from '../services/taskService';

/**
 * Fetches and manages the task list from the backend API for a given filter object.
 */
export function useTasks(filters) {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const filterKey = JSON.stringify(filters);

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await getTasks(JSON.parse(filterKey));
      setTasks(response.data || []);
    } catch (err) {
      setError(err.message || 'Failed to load tasks');
    } finally {
      setLoading(false);
    }
  }, [filterKey]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  return {
    tasks,
    setTasks,
    loading,
    error,
    refetch: fetchTasks,
  };
}
