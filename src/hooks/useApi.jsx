import React from 'react';
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { token } from '../services/backend';

export function useApi(loader, deps = []) {
  const [state, setState] = React.useState({ data: null, loading: true, error: '' });
  const reload = React.useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: '' }));
    try {
      setState({ data: await loader(), loading: false, error: '' });
    } catch (e) {
      setState({ data: null, loading: false, error: e.message });
    }
  }, deps);

  React.useEffect(() => {
    if (token()) reload();
    else
      setState({
        data: null,
        loading: false,
        error: 'Sign in through the Attack Testing Lab to connect to AgentShield.',
      });
  }, [reload]);

  return { ...state, reload };
}

export function useNotification() {
  const [notice, setNotice] = React.useState(null);
  const notify = (message, type = 'success') => {
    setNotice({ message, type });
    window.setTimeout(() => setNotice(null), 3500);
  };
  return { notice, notify };
}

export function Notification({ notice }) {
  if (!notice) return null;
  const isError = notice.type === 'error';
  return (
    <div role="status" className={`toast ${isError ? 'toast--error' : 'toast--success'}`}>
      {isError ? (
        <AlertCircle size={16} className="shrink-0" />
      ) : (
        <CheckCircle2 size={16} className="shrink-0" />
      )}
      <span>{notice.message}</span>
    </div>
  );
}

export function ApiState({
  loading,
  error,
  children,
  empty = false,
  emptyText = 'No records found.',
}) {
  if (loading) {
    return (
      <div className="panel state-box">
        <Loader2 size={20} className="animate-spin" style={{ color: 'var(--color-primary)' }} />
        <span>Loading live data…</span>
      </div>
    );
  }
  if (error) {
    return (
      <div className="panel state-box state-box--error">
        <AlertCircle size={20} />
        <span>{error}</span>
      </div>
    );
  }
  if (empty) {
    return <div className="panel state-box">{emptyText}</div>;
  }
  return children;
}
