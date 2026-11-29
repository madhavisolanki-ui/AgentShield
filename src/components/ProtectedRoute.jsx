import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { apiRequest, token } from '../services/backend';

export default function ProtectedRoute({ children }) {
  const location = useLocation();
  const [checking, setChecking] = React.useState(Boolean(token()));
  const [valid, setValid] = React.useState(Boolean(token()));

  React.useEffect(() => {
    if (!token()) {
      setChecking(false);
      setValid(false);
      return;
    }
    apiRequest('/auth/me')
      .then(() => {
        setValid(true);
        setChecking(false);
      })
      .catch(() => {
        localStorage.removeItem('agentshield_access_token');
        setValid(false);
        setChecking(false);
      });
  }, []);

  if (checking) {
    return (
      <main className="auth-page">
        <div className="state-box">Checking secure session…</div>
      </main>
    );
  }
  if (!valid) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return children;
}
