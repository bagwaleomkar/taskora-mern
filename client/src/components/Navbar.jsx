import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ChevronDown, LogOut, Menu, Plus, Search, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../hooks/useToast';

function getPageMeta(pathname) {
  if (pathname === '/') {
    return {
      title: 'Dashboard',
      subtitle: 'Real-time overview of your tasks, deadlines, and progress',
    };
  }
  if (pathname === '/tasks') {
    return {
      title: 'All Tasks',
      subtitle: 'Search, filter, sort, and manage your private tasks',
    };
  }
  if (pathname === '/tasks/new') {
    return {
      title: 'Create Task',
      subtitle: 'Add a new task assigned privately to your account',
    };
  }
  if (/^\/tasks\/[^/]+\/edit$/.test(pathname)) {
    return {
      title: 'Edit Task',
      subtitle: 'Update task details and save changes to MongoDB',
    };
  }
  if (/^\/tasks\/[^/]+$/.test(pathname)) {
    return {
      title: 'Task Details',
      subtitle: 'Inspect information and update workflow status',
    };
  }
  if (pathname === '/profile') {
    return {
      title: 'Account Profile',
      subtitle: 'View your account details and session security',
    };
  }
  return { title: 'Taskora', subtitle: 'Smart Task & Project Management' };
}

function getInitials(name = '') {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || '')
      .join('') || 'U'
  );
}

export default function Navbar({ onOpenMobileMenu }) {
  const { user, logout } = useAuth();
  const toast = useToast();
  const location = useLocation();
  const navigate = useNavigate();

  const [quickQuery, setQuickQuery] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  const { title, subtitle } = getPageMeta(location.pathname);

  useEffect(() => {
    function handleOutsideClick(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    }
    function handleEsc(e) {
      if (e.key === 'Escape') setMenuOpen(false);
    }
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const trimmed = quickQuery.trim();
    if (trimmed) {
      navigate(`/tasks?search=${encodeURIComponent(trimmed)}`);
    } else {
      navigate('/tasks');
    }
  };

  const handleLogout = async () => {
    setMenuOpen(false);
    await logout();
    toast.info('You have been logged out.');
    navigate('/login', { replace: true });
  };

  return (
    <header className="navbar">
      <div className="navbar-left">
        <button
          type="button"
          className="icon-btn bordered mobile-menu-btn"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
        >
          <Menu size={18} />
        </button>

        <div className="navbar-heading">
          <div className="navbar-title">{title}</div>
          <div className="navbar-subtitle">{subtitle}</div>
        </div>
      </div>

      <div className="navbar-right">
        <form className="navbar-search" onSubmit={handleSearchSubmit} role="search">
          <Search size={15} aria-hidden="true" />
          <input
            type="search"
            value={quickQuery}
            onChange={(e) => setQuickQuery(e.target.value)}
            placeholder="Quick search tasks..."
            aria-label="Quick search tasks"
          />
        </form>

        <Link to="/tasks/new" className="btn btn-primary btn-sm">
          <Plus size={16} aria-hidden="true" />
          <span className="btn-label-hide-mobile">New Task</span>
        </Link>

        {user && (
          <div className="user-menu-wrap" ref={menuRef}>
            <button
              type="button"
              className="user-menu-trigger"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              aria-label="Open account menu"
            >
              <span className="user-avatar" aria-hidden="true">
                {getInitials(user.name)}
              </span>
              <span className="user-menu-name btn-label-hide-mobile">{user.name}</span>
              <ChevronDown size={14} aria-hidden="true" className="btn-label-hide-mobile" />
            </button>

            {menuOpen && (
              <div className="user-dropdown" role="menu">
                <div className="user-dropdown-header">
                  <div className="user-dropdown-name">{user.name}</div>
                  <div className="user-dropdown-email">{user.email}</div>
                </div>
                <div className="user-dropdown-divider" />
                <Link
                  to="/profile"
                  role="menuitem"
                  className="user-dropdown-item"
                  onClick={() => setMenuOpen(false)}
                >
                  <User size={15} aria-hidden="true" />
                  Account Profile
                </Link>
                <button
                  type="button"
                  role="menuitem"
                  className="user-dropdown-item danger"
                  onClick={handleLogout}
                >
                  <LogOut size={15} aria-hidden="true" />
                  Log Out
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
