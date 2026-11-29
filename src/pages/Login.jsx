import React from 'react';
import { Eye, EyeOff, LockKeyhole, Shield } from 'lucide-react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { login, token } from '../services/backend';

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const [showPassword, setShowPassword] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');

  if (token()) return <Navigate to="/app/overview" replace />;

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      navigate(location.state?.from || '/app/overview', { replace: true });
    } catch (err) {
      setError(err.message || 'Unable to authenticate.');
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
            Independent enforcement
          </div>
          <h1 className="auth-heading">Welcome back</h1>
          <p className="auth-subheading">Sign in to monitor and protect your AI agents.</p>
        </div>

        <form onSubmit={submit} className="auth-form">
          <label className="field-label">
            Work email
            <div className="field-control">
              <input
                className="input"
                type="email"
                placeholder="you@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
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
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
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
            {loading ? <span className="spinner-inline" /> : <LockKeyhole size={16} />}
            <span>{loading ? 'Signing in…' : 'Sign in'}</span>
          </button>
        </form>

        <div className="auth-footer-link">
          Need an account?{' '}
          <Link to="/register" className="auth-link">
            Create account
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
