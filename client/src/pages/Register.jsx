import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Check,
  CheckSquare,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  User,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../hooks/useToast';

const PASSWORD_CHECKS = [
  { key: 'length', label: 'At least 8 characters', test: (pw) => pw.length >= 8 },
  { key: 'lower', label: 'One lowercase letter', test: (pw) => /[a-z]/.test(pw) },
  { key: 'upper', label: 'One uppercase letter', test: (pw) => /[A-Z]/.test(pw) },
  { key: 'number', label: 'One number', test: (pw) => /\d/.test(pw) },
  {
    key: 'special',
    label: 'One special character',
    test: (pw) => /[^A-Za-z0-9]/.test(pw),
  },
];

export default function Register() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [values, setValues] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const strength = useMemo(() => {
    const passed = PASSWORD_CHECKS.filter((c) => c.test(values.password)).length;
    const label =
      passed <= 1
        ? 'Weak'
        : passed <= 3
        ? 'Fair'
        : passed === 4
        ? 'Good'
        : 'Strong';
    const tone =
      passed <= 1 ? 'danger' : passed <= 3 ? 'warning' : passed === 4 ? 'info' : 'success';
    return { passed, total: PASSWORD_CHECKS.length, label, tone };
  }, [values.password]);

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
    const name = values.name.trim();
    const email = values.email.trim();

    if (name.length < 2) {
      next.name = 'Full name must be at least 2 characters.';
    } else if (name.length > 80) {
      next.name = 'Full name cannot exceed 80 characters.';
    }

    if (!email) {
      next.email = 'Email address is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      next.email = 'Please enter a valid email address.';
    }

    if (!values.password) {
      next.password = 'Password is required.';
    } else if (strength.passed < PASSWORD_CHECKS.length) {
      next.password = 'Please satisfy all password strength requirements.';
    }

    if (!values.confirmPassword) {
      next.confirmPassword = 'Please confirm your password.';
    } else if (values.confirmPassword !== values.password) {
      next.confirmPassword = 'Passwords do not match.';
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
      const normalizedEmail = values.email.trim().toLowerCase();
      await register({
        name: values.name.trim(),
        email: normalizedEmail,
        password: values.password,
        confirmPassword: values.confirmPassword,
      });

      toast.success('Account created successfully! Please sign in.');
      navigate('/login', {
        replace: true,
        state: { registeredEmail: normalizedEmail },
      });
    } catch (err) {
      setFormError(err.message || 'Could not create account. Please try again.');
      if (err.fieldErrors?.length) {
        const mapped = {};
        for (const item of err.fieldErrors) {
          if (item.field) mapped[item.field] = item.message;
        }
        setErrors(mapped);
      }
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
            <h1>Create your personal Taskora account.</h1>
            <p>
              Keep every project, deadline, and productivity metric strictly private
              to your account with end-to-end ownership enforcement.
            </p>
          </div>

          <div className="auth-feature-list">
            <div className="auth-feature-item">
              <ShieldCheck size={18} aria-hidden="true" />
              <span>Your tasks are visible and editable only by you</span>
            </div>
            <div className="auth-feature-item">
              <Lock size={18} aria-hidden="true" />
              <span>Salted bcrypt password hashing—never stored in plain text</span>
            </div>
          </div>
        </div>

        {/* Right form panel */}
        <div className="auth-form-panel">
          <div className="auth-card">
            <div className="auth-card-header">
              <h2>Create an account</h2>
              <p>Sign up to start managing your personal tasks in Taskora.</p>
            </div>

            {formError && (
              <div className="auth-error-banner" role="alert">
                <AlertCircle size={16} aria-hidden="true" />
                <span>{formError}</span>
              </div>
            )}

            <form className="task-form" onSubmit={handleSubmit} noValidate>
              <div className="form-group">
                <label htmlFor="reg-name" className="form-label">
                  Full Name
                </label>
                <div className="input-with-icon">
                  <User size={16} className="input-lead-icon" aria-hidden="true" />
                  <input
                    id="reg-name"
                    type="text"
                    className={`form-input has-lead-icon ${errors.name ? 'error' : ''}`}
                    placeholder="e.g., Aarav Sharma"
                    value={values.name}
                    onChange={handleChange('name')}
                    autoComplete="name"
                    autoFocus
                  />
                </div>
                {errors.name && (
                  <div className="form-error">
                    <AlertCircle size={13} aria-hidden="true" />
                    {errors.name}
                  </div>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="reg-email" className="form-label">
                  Email Address
                </label>
                <div className="input-with-icon">
                  <Mail size={16} className="input-lead-icon" aria-hidden="true" />
                  <input
                    id="reg-email"
                    type="email"
                    className={`form-input has-lead-icon ${errors.email ? 'error' : ''}`}
                    placeholder="you@example.com"
                    value={values.email}
                    onChange={handleChange('email')}
                    autoComplete="email"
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
                <label htmlFor="reg-password" className="form-label">
                  Password
                </label>
                <div className="input-with-icon">
                  <Lock size={16} className="input-lead-icon" aria-hidden="true" />
                  <input
                    id="reg-password"
                    type={showPassword ? 'text' : 'password'}
                    className={`form-input has-lead-icon has-trail-icon ${
                      errors.password ? 'error' : ''
                    }`}
                    placeholder="Create a strong password"
                    value={values.password}
                    onChange={handleChange('password')}
                    autoComplete="new-password"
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

                {values.password && (
                  <div className="password-strength-box">
                    <div className="password-strength-head">
                      <span>Password strength</span>
                      <span className={`strength-label ${strength.tone}`}>
                        {strength.label}
                      </span>
                    </div>
                    <div className="progress-track thin">
                      <div
                        className={`progress-fill ${strength.tone}`}
                        style={{
                          width: `${(strength.passed / strength.total) * 100}%`,
                        }}
                      />
                    </div>
                    <ul className="password-rules-list">
                      {PASSWORD_CHECKS.map((rule) => {
                        const met = rule.test(values.password);
                        return (
                          <li key={rule.key} className={met ? 'met' : ''}>
                            <Check size={12} aria-hidden="true" />
                            <span>{rule.label}</span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}

                {errors.password && (
                  <div className="form-error">
                    <AlertCircle size={13} aria-hidden="true" />
                    {errors.password}
                  </div>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="reg-confirm" className="form-label">
                  Confirm Password
                </label>
                <div className="input-with-icon">
                  <Lock size={16} className="input-lead-icon" aria-hidden="true" />
                  <input
                    id="reg-confirm"
                    type={showConfirm ? 'text' : 'password'}
                    className={`form-input has-lead-icon has-trail-icon ${
                      errors.confirmPassword ? 'error' : ''
                    }`}
                    placeholder="Re-enter your password"
                    value={values.confirmPassword}
                    onChange={handleChange('confirmPassword')}
                    autoComplete="new-password"
                  />
                  <button
                    type="button"
                    className="input-trail-btn"
                    onClick={() => setShowConfirm((prev) => !prev)}
                    aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                  >
                    {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {errors.confirmPassword && (
                  <div className="form-error">
                    <AlertCircle size={13} aria-hidden="true" />
                    {errors.confirmPassword}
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
                    Creating account...
                  </>
                ) : (
                  <>
                    <UserPlus size={16} aria-hidden="true" />
                    Create Account
                  </>
                )}
              </button>
            </form>

            <div className="auth-card-footer">
              Already have an account?{' '}
              <Link to="/login" className="auth-link">
                Sign in
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
