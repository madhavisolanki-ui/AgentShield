import React from 'react';
import { Eye, EyeOff, LockKeyhole, Shield, UserPlus } from 'lucide-react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { register, token } from '../services/backend';

export default function Register() {
  const navigate = useNavigate();
  const location = useLocation();
  const [showPassword, setShowPassword] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState('');
  const [form, setForm] = React.useState({
    fullName: '',
    organization: '',
    email: '',
    password: '',
  });

  if (token()) return <Navigate to="/app/overview" replace />;

  const update = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      await register(form.email, form.password, form.fullName, form.organization);
      navigate(location.state?.from || '/app/overview', { replace: true });
    } catch (err) {
      setError(err.message || 'Unable to create account.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-page">
      <div className="auth-grid" />
      <div className="auth-card">
        <div className="auth-brand">
          <div className="auth-logo">
            <Shield size={20} />
          </div>
          <div>
            <div className="brand-title">
              Agent<span className="brand-wordmark">Shield</span>
            </div>
            <div className="brand-subtitle">Security console</div>
          </div>
        </div>

        <div className="auth-header">
          <div className="hero-eyebrow">
            <LockKeyhole size={12} />
            Workspace onboarding
          </div>
          <h1 className="auth-heading">Create your workspace</h1>
          <p className="auth-subheading">Set up a secure workspace for your AI agents.</p>
        </div>

        <form onSubmit={submit} className="auth-form">
          <label className="field-label">
            Full name
            <div className="field-control">
              <input
                className="input"
                placeholder="Alex Morgan"
                value={form.fullName}
                onChange={(e) => update('fullName', e.target.value)}
                minLength="2"
                required
              />
            </div>
          </label>

          <label className="field-label">
            Organization name
            <div className="field-control">
              <input
                className="input"
                placeholder="Northstar Labs"
                value={form.organization}
                onChange={(e) => update('organization', e.target.value)}
                minLength="2"
                required
              />
            </div>
          </label>

          <label className="field-label">
            Work email
            <div className="field-control">
              <input
                className="input"
                type="email"
                placeholder="you@company.com"
                value={form.email}
                onChange={(e) => update('email', e.target.value)}
                required
              />
            </div>
          </label>

          <label className="field-label">
            Password
            <div className="field-control password-wrap">
              <input
                className="input"
                type={showPassword ? 'text' : 'password'}
                placeholder="At least 8 characters"
                value={form.password}
                onChange={(e) => update('password', e.target.value)}
                minLength="8"
                required
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </label>

          {error && <div className="auth-error">{error}</div>}

          <button type="submit" className="btn-primary btn-full" disabled={loading}>
            {loading ? <span className="spinner-inline" /> : <UserPlus size={16} />}
            <span>{loading ? 'Creating account…' : 'Create account'}</span>
          </button>
        </form>

        <div className="auth-footer-link">
          Already have an account?{' '}
          <Link to="/login" className="auth-link">
            Sign in
          </Link>
        </div>

        <div className="auth-security-note">
          <LockKeyhole size={12} />
          Your agent credentials stay protected by the backend.
        </div>
      </div>
    </main>
  );
}
