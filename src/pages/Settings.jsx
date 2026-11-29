import React from 'react';
import { Check, KeyRound, Save, ShieldCheck, UserRound } from 'lucide-react';
import { apiRequest } from '../services/backend';
import { ApiState, Notification, useApi, useNotification } from '../hooks/useApi';
import { ConfirmButton, SectionTitle } from '../components/ui';

export default function Settings() {
  const state = useApi(() => apiRequest('/auth/me'));
  const { notice, notify } = useNotification();
  const [name, setName] = React.useState('');

  React.useEffect(() => {
    if (state.data) setName(state.data.full_name);
  }, [state.data]);

  const save = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/auth/me', {
        method: 'PATCH',
        body: JSON.stringify({ full_name: name }),
      });
      notify('Profile saved');
      state.reload();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <>
      <Notification notice={notice} />
      <SectionTitle
        title="Settings"
        subtitle="Manage your authenticated profile and workspace configuration."
        action={
          notice ? (
            <span className="status-pill status-pill--live">
              <Check size={14} />
              Saved
            </span>
          ) : null
        }
      />

      <ApiState {...state}>
        {state.data && (
          <div className="settings-grid">
            <form onSubmit={save} className="panel panel-padded form-stack">
              <h3 className="settings-card-title" style={{ marginBottom: 4 }}>
                <UserRound size={16} style={{ color: 'var(--color-primary)' }} />
                <span>User profile</span>
              </h3>

              <label className="field-label">
                Full name
                <div className="field-control">
                  <input
                    className="input"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    minLength="2"
                    required
                  />
                </div>
              </label>

              <label className="field-label">
                Work email
                <div className="field-control">
                  <input className="input" readOnly value={state.data.email} />
                </div>
              </label>

              <div style={{ paddingTop: 4 }}>
                <ConfirmButton type="submit">
                  <Save size={14} />
                  Save profile
                </ConfirmButton>
              </div>
            </form>

            <div className="panel panel-padded">
              <h3 className="settings-card-title">
                <ShieldCheck size={16} style={{ color: 'var(--color-primary)' }} />
                <span>Organization</span>
              </h3>
              <div className="field-label">Organization ID</div>
              <div className="settings-org-box">{state.data.organization_id}</div>
              <div className="settings-info-banner">
                Runtime credentials are issued per agent and stored as hashes. They are never
                displayed from this page.
              </div>
            </div>

            <div className="panel panel-padded">
              <h3 className="settings-card-title">
                <KeyRound size={16} style={{ color: 'var(--color-primary)' }} />
                <span>Secret management</span>
              </h3>
              <p className="section-subtitle">
                API key rotation and secret provider integration are deployment concerns. Configure
                production secrets through your hosting provider and PostgreSQL secret manager.
              </p>
            </div>

            <div className="panel panel-padded">
              <h3 className="settings-card-title">Notification preferences</h3>
              <div>
                {[
                  'Blocked critical actions',
                  'New approval requests',
                  'Weekly security digest',
                ].map((x, i) => (
                  <label key={x} className="pref-row">
                    <span>{x}</span>
                    <input type="checkbox" defaultChecked={i < 2} className="pref-checkbox" />
                  </label>
                ))}
              </div>
            </div>
          </div>
        )}
      </ApiState>
    </>
  );
}
