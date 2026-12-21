import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  LayoutDashboard,
  ListTodo,
  LogOut,
  PlusCircle,
  UserCircle,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { checkHealth } from '../services/taskService';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../hooks/useToast';

const PRIMARY_NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/tasks', label: 'All Tasks', icon: ListTodo, end: true },
  { to: '/tasks/new', label: 'Create Task', icon: PlusCircle, end: true },
  { to: '/profile', label: 'Account', icon: UserCircle, end: true },
];

const QUICK_FILTERS = [
  { to: '/tasks?status=In%20Progress', label: 'In Progress', dot: 'warning', match: 'In Progress' },
  { to: '/tasks?status=Overdue', label: 'Overdue', dot: 'danger', match: 'Overdue' },
  { to: '/tasks?status=Completed', label: 'Completed', dot: 'success', match: 'Completed' },
];

export default function Sidebar({
  collapsed,
  mobileOpen,
  onToggleCollapse,
  onCloseMobile,
}) {
  const location = useLocation();
  const navigate = useNavigate();
  const { logout } = useAuth();
  const toast = useToast();
  const [health, setHealth] = useState({ status: 'checking', db: 'checking' });

  const handleLogout = async () => {
    onCloseMobile();
    await logout();
    toast.info('You have been logged out.');
    navigate('/login', { replace: true });
  };

  useEffect(() => {
    let active = true;

    async function ping() {
      try {
        const res = await checkHealth();
        if (active) {
          setHealth({
            status: res.data?.status === 'ok' ? 'online' : 'offline',
            db: res.data?.database || 'unknown',
          });
        }
      } catch {
        if (active) {
          setHealth({ status: 'offline', db: 'unreachable' });
        }
      }
    }

    ping();
    const interval = setInterval(ping, 30000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  const currentStatusParam = new URLSearchParams(location.search).get('status');

  return (
    <>
      <div
        className={`sidebar-backdrop ${mobileOpen ? 'visible' : ''}`}
        onClick={onCloseMobile}
        aria-hidden="true"
      />
      <aside
        className={`sidebar ${collapsed ? 'collapsed' : ''} ${
          mobileOpen ? 'mobile-open' : ''
        }`}
        aria-label="Primary navigation"
      >
        <div className="sidebar-brand">
          <Link to="/" className="brand-link" onClick={onCloseMobile}>
            <span className="brand-logo" aria-hidden="true">
              <CheckSquare size={18} strokeWidth={2.4} />
            </span>
            {!collapsed && (
              <span className="brand-text">
                <span className="brand-name">Taskora</span>
                <span className="brand-tagline">Smart Task Manager</span>
              </span>
            )}
          </Link>
          <button
            type="button"
            className="sidebar-close-btn"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-nav">
          <div>
            {!collapsed && <div className="nav-section-label">Workspace</div>}
            <div className="nav-list">
              {PRIMARY_NAV.map((item) => {
                const Icon = item.icon;
                const isTaskSubroute =
                  item.to === '/tasks' &&
                  location.pathname.startsWith('/tasks/') &&
                  location.pathname !== '/tasks/new';
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      `nav-item ${
                        (isActive || isTaskSubroute) &&
                        !(item.to === '/tasks' && currentStatusParam)
                          ? 'active'
                          : ''
                      }`
                    }
                    onClick={onCloseMobile}
                    title={collapsed ? item.label : undefined}
                  >
                    <Icon size={18} aria-hidden="true" />
                    {!collapsed && <span>{item.label}</span>}
                  </NavLink>
                );
              })}
            </div>
          </div>

          {!collapsed && (
            <div>
              <div className="nav-section-label">Quick Views</div>
              <div className="nav-list">
                {QUICK_FILTERS.map((qf) => {
                  const isActive =
                    location.pathname === '/tasks' && currentStatusParam === qf.match;
                  return (
                    <Link
                      key={qf.match}
                      to={qf.to}
                      className={`nav-item ${isActive ? 'active' : ''}`}
                      onClick={onCloseMobile}
                    >
                      <span className={`nav-item-dot ${qf.dot}`} aria-hidden="true" />
                      <span>{qf.label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}
        </nav>

        <div className="sidebar-footer">
          <div
            className="health-pill"
            title={`API: ${health.status} | MongoDB: ${health.db}`}
          >
            <span className={`health-dot ${health.status}`} aria-hidden="true" />
            {!collapsed && (
              <div className="health-meta">
                <span className="health-title">
                  {health.status === 'online'
                    ? 'System Online'
                    : health.status === 'checking'
                    ? 'Checking API...'
                    : 'API Offline'}
                </span>
                <span className="health-sub">MongoDB: {health.db}</span>
              </div>
            )}
          </div>

          <button
            type="button"
            className="sidebar-logout-btn"
            onClick={handleLogout}
            title={collapsed ? 'Log Out' : undefined}
          >
            <LogOut size={16} aria-hidden="true" />
            {!collapsed && <span>Log Out</span>}
          </button>

          <button
            type="button"
            className="collapse-toggle-btn"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? (
              <ChevronRight size={16} />
            ) : (
              <>
                <ChevronLeft size={16} />
                <span>Collapse</span>
              </>
            )}
          </button>
        </div>
      </aside>
    </>
  );
}
