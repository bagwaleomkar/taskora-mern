import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Clock,
  ListChecks,
  Plus,
  RefreshCw,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { getTaskStats } from '../services/taskService';
import { useAuth } from '../context/AuthContext';
import DashboardCard from '../components/DashboardCard';
import AnalyticsCharts from '../components/AnalyticsCharts';
import StatusBadge from '../components/StatusBadge';
import PriorityBadge from '../components/PriorityBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';
import EmptyState from '../components/EmptyState';
import { formatDate, getDeadlineMeta, isTaskOverdue } from '../utils/dateUtils';

function getProductivityMessage(stats) {
  if (!stats || stats.total === 0) return '';
  if (stats.completionPercentage === 100) {
    return 'All tasks are completed. Great job staying completely on top of your backlog!';
  }
  if (stats.overdue > 0) {
    return `You have ${stats.overdue} overdue ${
      stats.overdue === 1 ? 'task' : 'tasks'
    } needing attention, with ${stats.inProgress} currently in progress.`;
  }
  if (stats.completedThisWeek > 0) {
    return `You completed ${stats.completedThisWeek} ${
      stats.completedThisWeek === 1 ? 'task' : 'tasks'
    } in the past 7 days with zero overdue items.`;
  }
  return `You are at ${stats.completionPercentage}% overall completion with ${
    stats.pending + stats.inProgress
  } active ${stats.pending + stats.inProgress === 1 ? 'task' : 'tasks'}.`;
}

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const loadStats = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);

    try {
      const response = await getTaskStats();
      setStats(response.data);
    } catch (err) {
      setError(err.message || 'Failed to load dashboard statistics.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadStats(false);
  }, [loadStats]);

  const todayLabel = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  if (loading) {
    return <LoadingSpinner label="Loading live dashboard metrics..." />;
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">
            {user?.name ? `Welcome back, ${user.name.split(' ')[0]}` : 'Workspace Dashboard'}
          </h1>
          <p className="page-description">{todayLabel}</p>
        </div>
        <div className="page-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => loadStats(true)}
            disabled={refreshing}
          >
            <RefreshCw size={15} className={refreshing ? 'spin-icon' : ''} aria-hidden="true" />
            {refreshing ? 'Refreshing...' : 'Refresh'}
          </button>
          <Link to="/tasks/new" className="btn btn-primary">
            <Plus size={16} aria-hidden="true" />
            Create Task
          </Link>
        </div>
      </div>

      {error && (
        <ErrorMessage
          title="Could not load dashboard"
          message={error}
          onRetry={() => loadStats(false)}
        />
      )}

      {!error && stats && (
        <>
          {stats.total === 0 ? (
            <div className="card">
              <EmptyState
                icon={ClipboardList}
                title="Welcome to Taskora"
                description="Your workspace database is currently empty. Create your first task to start tracking progress, deadlines, and live productivity analytics."
                action={
                  <Link to="/tasks/new" className="btn btn-primary">
                    <Plus size={16} aria-hidden="true" />
                    Create Your First Task
                  </Link>
                }
              />
            </div>
          ) : (
            <>
              {/* Productivity summary banner */}
              <div className="productivity-banner">
                <div className="productivity-banner-left">
                  <div className="productivity-banner-icon">
                    <Sparkles size={18} aria-hidden="true" />
                  </div>
                  <div className="productivity-banner-text">
                    <strong>Productivity Summary:</strong>{' '}
                    {getProductivityMessage(stats)}
                  </div>
                </div>
                <Link to="/tasks" className="card-link" style={{ flexShrink: 0 }}>
                  Manage tasks <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </div>

              {/* 6 Dynamic KPI Stat Cards */}
              <div className="stats-grid">
                <DashboardCard
                  label="Total Tasks"
                  value={stats.total}
                  icon={ListChecks}
                  tone="indigo"
                  footerText="Stored in MongoDB (taskora_db)"
                />
                <DashboardCard
                  label="Completed Tasks"
                  value={stats.completed}
                  icon={CheckCircle2}
                  tone="success"
                  footerText={`${stats.completedThisWeek} completed in last 7 days`}
                />
                <DashboardCard
                  label="Pending Tasks"
                  value={stats.pending}
                  icon={Clock}
                  tone="slate"
                  footerText="Waiting to be started"
                />
                <DashboardCard
                  label="In Progress Tasks"
                  value={stats.inProgress}
                  icon={CalendarClock}
                  tone="info"
                  footerText="Currently being worked on"
                />
                <DashboardCard
                  label="Overdue Tasks"
                  value={stats.overdue}
                  icon={AlertTriangle}
                  tone="danger"
                  alert={stats.overdue > 0}
                  footerText={
                    stats.overdue > 0
                      ? 'Past due date & incomplete'
                      : 'No overdue tasks right now'
                  }
                />
                <DashboardCard
                  label="Completion Rate"
                  value={`${stats.completionPercentage}%`}
                  icon={TrendingUp}
                  tone={stats.completionPercentage >= 75 ? 'success' : 'indigo'}
                  progress={stats.completionPercentage}
                  footerText={`${stats.completed} of ${stats.total} tasks completed`}
                />
              </div>

              {/* Visual Analytics */}
              <AnalyticsCharts stats={stats} />

              {/* Recent Tasks & Upcoming Deadlines */}
              <div className="dashboard-grid-2">
                <section className="card">
                  <div className="card-header">
                    <div>
                      <h2 className="card-title">Recent Tasks</h2>
                      <p className="card-subtitle">Latest tasks added to your workspace</p>
                    </div>
                    <Link to="/tasks" className="card-link">
                      View all <ArrowRight size={14} aria-hidden="true" />
                    </Link>
                  </div>

                  <div className="task-mini-list">
                    {stats.recentTasks.map((task) => {
                      const taskId = task.id || task._id;
                      const overdue = isTaskOverdue(task);
                      return (
                        <Link
                          key={taskId}
                          to={`/tasks/${taskId}`}
                          className="task-mini-item"
                        >
                          <div className="task-mini-main">
                            <div className="task-mini-title">{task.title}</div>
                            <div className="task-mini-meta">
                              <span>{task.category}</span>
                              <span>·</span>
                              <span>Created {formatDate(task.createdAt)}</span>
                            </div>
                          </div>
                          <div className="task-mini-right">
                            <PriorityBadge priority={task.priority} />
                            <StatusBadge
                              status={task.status}
                              isOverdue={overdue}
                              showOverdue={false}
                            />
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </section>

                <section className="card">
                  <div className="card-header">
                    <div>
                      <h2 className="card-title">Upcoming Deadlines</h2>
                      <p className="card-subtitle">Incomplete tasks ordered by due date</p>
                    </div>
                    <Link to="/tasks?sort=due_asc" className="card-link">
                      Sort by due <ArrowRight size={14} aria-hidden="true" />
                    </Link>
                  </div>

                  {stats.upcomingDeadlines.length === 0 ? (
                    <EmptyState
                      compact
                      icon={CalendarClock}
                      title="No upcoming deadlines"
                      description="Assign due dates to your active tasks to monitor deadlines here."
                    />
                  ) : (
                    <div className="task-mini-list">
                      {stats.upcomingDeadlines.map((task) => {
                        const taskId = task.id || task._id;
                        const meta = getDeadlineMeta(task);
                        return (
                          <Link
                            key={taskId}
                            to={`/tasks/${taskId}`}
                            className="task-mini-item"
                          >
                            <div className="task-mini-main">
                              <div className="task-mini-title">{task.title}</div>
                              <div className="task-mini-meta">
                                <span>{task.category}</span>
                                <span>·</span>
                                <span className="tabular-nums">
                                  Due {formatDate(task.dueDate)}
                                </span>
                              </div>
                            </div>
                            <div className="task-mini-right">
                              <span className={`deadline-tag ${meta.tone}`}>
                                {meta.label}
                              </span>
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </section>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
