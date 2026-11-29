import React from 'react';
import { Edit3, Plus, Trash2 } from 'lucide-react';
import { apiRequest } from '../services/backend';
import { ApiState, Notification, useApi, useNotification } from '../hooks/useApi';
import { Badge, ConfirmButton, Modal, SectionTitle } from '../components/ui';

export default function Policies() {
  const state = useApi(() => apiRequest('/policies?page_size=100'));
  const [modal, setModal] = React.useState(false);
  const [editing, setEditing] = React.useState(null);
  const [form, setForm] = React.useState({
    name: '',
    description: '',
    action_pattern: '*',
    decision: 'BLOCK',
    conditions: '{}',
  });
  const { notice, notify } = useNotification();

  const open = (p) => {
    setEditing(p);
    setForm({
      name: p?.name || '',
      description: p?.description || '',
      action_pattern: p?.action_pattern || '*',
      decision: p?.decision || 'BLOCK',
      conditions: JSON.stringify(p?.conditions || {}),
    });
  };

  const save = async (e) => {
    e.preventDefault();
    try {
      const body = {
        name: form.name,
        description: form.description,
        action_pattern: form.action_pattern,
        decision: form.decision,
        conditions: JSON.parse(form.conditions || '{}'),
      };
      await apiRequest(editing ? `/policies/${editing.id}` : '/policies', {
        method: editing ? 'PATCH' : 'POST',
        body: JSON.stringify(body),
      });
      notify(editing ? 'Policy updated' : 'Policy created');
      setModal(false);
      state.reload();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const remove = async (id) => {
    try {
      await apiRequest(`/policies/${id}`, { method: 'DELETE' });
      notify('Policy deleted');
      state.reload();
    } catch (e) {
      notify(e.message, 'error');
    }
  };

  const items = state.data?.items || [];

  return (
    <>
      <Notification notice={notice} />
      <SectionTitle
        title="Security policies"
        subtitle="Live organization policies enforced by the runtime gateway."
        action={
          <ConfirmButton
            onClick={() => {
              setEditing(null);
              open(null);
              setModal(true);
            }}
          >
            <Plus size={14} />
            Create policy
          </ConfirmButton>
        }
      />

      <div className="panel panel-overflow-hidden">
        <ApiState
          {...state}
          empty={!items.length}
          emptyText="No policies configured. The runtime defaults to deny."
        >
          <div tabIndex={0} role="region" aria-label="Security policies table" className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  {['Policy', 'Agent', 'Action pattern', 'Decision', 'Actions'].map((h) => (
                    <th key={h}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {items.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <div className="agent-card-name">{p.name}</div>
                      <div className="feed-item-sub">{p.description}</div>
                    </td>
                    <td className="font-mono" style={{ color: 'var(--text-secondary)' }}>
                      {p.agent_id || 'All agents'}
                    </td>
                    <td className="font-mono" style={{ color: 'var(--color-primary-hover)' }}>
                      {p.action_pattern}
                    </td>
                    <td>
                      <Badge tone={p.decision}>{p.decision}</Badge>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        <button
                          type="button"
                          onClick={() => {
                            open(p);
                            setModal(true);
                          }}
                          className="btn-icon"
                          aria-label={`Edit ${p.name}`}
                        >
                          <Edit3 size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() => remove(p.id)}
                          className="btn-icon btn-icon--danger"
                          aria-label={`Delete ${p.name}`}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </ApiState>
      </div>

      {modal && (
        <Modal
          title={editing ? 'Edit security policy' : 'Create security policy'}
          onClose={() => setModal(false)}
        >
          <form onSubmit={save} className="form-stack">
            <label className="field-label">
              Policy name
              <div className="field-control">
                <input
                  className="input"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>
            </label>
            <label className="field-label">
              Description
              <div className="field-control">
                <textarea
                  className="input"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  required
                />
              </div>
            </label>
            <label className="field-label">
              Action pattern
              <div className="field-control">
                <input
                  className="input font-mono"
                  value={form.action_pattern}
                  onChange={(e) => setForm({ ...form, action_pattern: e.target.value })}
                  required
                />
              </div>
            </label>
            <label className="field-label">
              Decision
              <div className="field-control select-wrap">
                <select
                  className="input"
                  value={form.decision}
                  onChange={(e) => setForm({ ...form, decision: e.target.value })}
                >
                  <option value="ALLOW">ALLOW</option>
                  <option value="BLOCK">BLOCK</option>
                  <option value="REQUIRE_APPROVAL">REQUIRE_APPROVAL</option>
                </select>
              </div>
            </label>
            <label className="field-label">
              Conditions JSON
              <div className="field-control">
                <input
                  className="input font-mono"
                  value={form.conditions}
                  onChange={(e) => setForm({ ...form, conditions: e.target.value })}
                />
              </div>
            </label>
            <div className="modal-footer">
              <ConfirmButton type="button" tone="secondary" onClick={() => setModal(false)}>
                Cancel
              </ConfirmButton>
              <ConfirmButton type="submit">
                {editing ? 'Save policy' : 'Create policy'}
              </ConfirmButton>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
