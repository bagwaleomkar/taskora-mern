import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckSquare,
  Eye,
  EyeOff,
  Lock,
  LogIn,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../hooks/useToast';

export default function Login() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const redirectTo = location.state?.from?.pathname || '/';
  const registeredEmail = location.state?.registeredEmail || '';

  const [values, setValues] = useState({
    email: registeredEmail,
    password: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (field) => (e) => {
    setValues((prev) => ({ ...prev, [field]: e.target.value }));
    setFormError('');
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const validate = () => {
    const next = {};
    if (!values.email.trim()) {
      next.email = 'Email address is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(values.email.trim())) {
      next.email = 'Please enter a valid email address.';
    }
    if (!values.password) {
      next.password = 'Password is required.';
    }
    return next;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validate();
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    setSubmitting(true);
    setFormError('');

    try {
      const res = await login({
        email: values.email.trim().toLowerCase(),
        password: values.password,
      });
      toast.success(`Welcome back, ${res.data?.user?.name || 'User'}!`);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setFormError(err.message || 'Invalid email or password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-split">
        {/* Left brand panel */}
        <div className="auth-brand-panel">
          <div className="auth-brand-top">
            <span className="brand-logo auth-logo-lg" aria-hidden="true">
              <CheckSquare size={22} strokeWidth={2.4} />
            </span>
            <div>
              <div className="auth-brand-name">Taskora</div>
              <div className="auth-brand-sub">Smart Task &amp; Project Management</div>
            </div>
          </div>

          <div className="auth-hero">
            <h1>Your private workspace for focused execution.</h1>
            <p>
              Organize tasks, monitor deadlines, and track real-time productivity
              analytics inside a secure, multi-user MongoDB-powered platform.
            </p>
          </div>

          <div className="auth-feature-list">
            <div className="auth-feature-item">
              <ShieldCheck size={18} aria-hidden="true" />
              <span>Private per-user task isolation enforced in MongoDB</span>
            </div>
            <div className="auth-feature-item">
              <Lock size={18} aria-hidden="true" />
              <span>Bcrypt password hashing with JWT &amp; HttpOnly refresh sessions</span>
            </div>
          </div>
        </div>

        {/* Right form panel */}
        <div className="auth-form-panel">
          <div className="auth-card">
            <div className="auth-card-header">
              <h2>Sign in to Taskora</h2>
              <p>Enter your credentials to access your private dashboard.</p>
            </div>

            {registeredEmail && !formError && (
              <div className="auth-success-banner" role="status">
                Account created for <strong>{registeredEmail}</strong>. Please sign in below.
              </div>
            )}

            {formError && (
              <div className="auth-error-banner" role="alert">
                <AlertCircle size={16} aria-hidden="true" />
                <span>{formError}</span>
              </div>
            )}

            <form className="task-form" onSubmit={handleSubmit} noValidate>
              <div className="form-group">
                <label htmlFor="login-email" className="form-label">
                  Email Address
                </label>
                <div className="input-with-icon">
                  <Mail size={16} className="input-lead-icon" aria-hidden="true" />
                  <input
                    id="login-email"
                    type="email"
                    className={`form-input has-lead-icon ${errors.email ? 'error' : ''}`}
                    placeholder="you@example.com"
                    value={values.email}
                    onChange={handleChange('email')}
                    autoComplete="email"
                    autoFocus={!registeredEmail}
                  />
                </div>
                {errors.email && (
                  <div className="form-error">
                    <AlertCircle size={13} aria-hidden="true" />
                    {errors.email}
                  </div>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="login-password" className="form-label">
                  Password
                </label>
                <div className="input-with-icon">
                  <Lock size={16} className="input-lead-icon" aria-hidden="true" />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    className={`form-input has-lead-icon has-trail-icon ${
                      errors.password ? 'error' : ''
                    }`}
                    placeholder="Enter your password"
                    value={values.password}
                    onChange={handleChange('password')}
                    autoComplete="current-password"
                    autoFocus={Boolean(registeredEmail)}
                  />
                  <button
                    type="button"
                    className="input-trail-btn"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {errors.password && (
                  <div className="form-error">
                    <AlertCircle size={13} aria-hidden="true" />
                    {errors.password}
                  </div>
                )}
              </div>

              <button
                type="submit"
                className="btn btn-primary btn-lg"
                style={{ width: '100%' }}
                disabled={submitting}
              >
                {submitting ? (
                  <>
                    <span
                      className="spinner sm"
                      style={{
                        borderTopColor: '#fff',
                        borderColor: 'rgba(255,255,255,0.35)',
                      }}
                    />
                    Signing in...
                  </>
                ) : (
                  <>
                    <LogIn size={16} aria-hidden="true" />
                    Sign In
                  </>
                )}
              </button>
            </form>

            <div className="auth-card-footer">
              Don&rsquo;t have an account?{' '}
              <Link to="/register" className="auth-link">
                Create an account
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
