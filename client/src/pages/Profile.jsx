import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Calendar,
  Hash,
  ListChecks,
  LogOut,
  Mail,
  ShieldCheck,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../hooks/useToast';
import { getCurrentUser } from '../services/authService';
import { formatDateTime } from '../utils/dateUtils';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';

function getInitials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');
}

export default function Profile() {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [profileData, setProfileData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [loggingOut, setLoggingOut] = useState(false);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getCurrentUser();
      setProfileData(res.data);
    } catch (err) {
      setError(err.message || 'Failed to load profile information.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      toast.info('You have been logged out safely.');
      navigate('/login', { replace: true });
    } catch {
      toast.error('Could not complete logout.');
      setLoggingOut(false);
    }
  };

  if (loading) {
    return <LoadingSpinner label="Loading account details..." />;
  }

  const activeUser = profileData?.user || user;
  const taskCount = profileData?.taskCount ?? 0;

  return (
    <div className="form-page-wrap">
      <div className="page-header">
        <div>
          <h1 className="page-title">Account Profile</h1>
          <p className="page-description">
            Manage your personal Taskora account and session security.
          </p>
        </div>
        <div className="page-actions">
          <button
            type="button"
            className="btn btn-danger-outline"
            onClick={handleLogout}
            disabled={loggingOut}
          >
            <LogOut size={15} aria-hidden="true" />
            {loggingOut ? 'Logging out...' : 'Log Out'}
          </button>
        </div>
      </div>

      {error && (
        <ErrorMessage
          title="Could not refresh profile"
          message={error}
          onRetry={loadProfile}
        />
      )}

      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-body">
          <div className="profile-hero">
            <div className="profile-avatar-lg" aria-hidden="true">
              {getInitials(activeUser?.name) || 'U'}
            </div>
            <div>
              <h2 className="profile-name">{activeUser?.name}</h2>
              <p className="profile-email">{activeUser?.email}</p>
            </div>
          </div>

          <div
            className="meta-list"
            style={{
              marginTop: 22,
              paddingTop: 18,
              borderTop: '1px solid var(--border)',
            }}
          >
            <div className="meta-row">
              <span className="meta-key">
                <User size={14} aria-hidden="true" /> Full Name
              </span>
              <span className="meta-value">{activeUser?.name}</span>
            </div>

            <div className="meta-row">
              <span className="meta-key">
                <Mail size={14} aria-hidden="true" /> Email Address
              </span>
              <span className="meta-value">{activeUser?.email}</span>
            </div>

            <div className="meta-row">
              <span className="meta-key">
                <ListChecks size={14} aria-hidden="true" /> Private Tasks Owned
              </span>
              <span className="meta-value tabular-nums">{taskCount}</span>
            </div>

            <div className="meta-row">
              <span className="meta-key">
                <Calendar size={14} aria-hidden="true" /> Member Since
              </span>
              <span className="meta-value tabular-nums">
                {formatDateTime(activeUser?.createdAt)}
              </span>
            </div>

            <div className="meta-row">
              <span className="meta-key">
                <Hash size={14} aria-hidden="true" /> Account ID
              </span>
              <span className="meta-value">
                <span className="meta-id">{activeUser?.id}</span>
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Security &amp; Session Details</h3>
            <p className="card-subtitle">How Taskora protects your account and tasks</p>
          </div>
        </div>
        <div className="card-body">
          <div className="security-note">
            <ShieldCheck size={20} className="security-note-icon" aria-hidden="true" />
            <div>
              <strong>Authenticated JWT Session Active</strong>
              <p>
                Your short-lived access token is kept strictly in browser memory and
                renewed silently through an HttpOnly refresh cookie. Every task query,
                update, deletion, and analytics calculation is restricted to your
                authenticated account ID inside MongoDB.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
