import React from 'react';
import { Check, Clock3, X } from 'lucide-react';
import { apiRequest } from '../services/backend';
import { ApiState, Notification, useApi, useNotification } from '../hooks/useApi';
import { Risk, SectionTitle } from '../components/ui';

export default function Approvals() {
  const state = useApi(() => apiRequest('/approvals?page_size=100'));
  const { notice, notify } = useNotification();

  const review = async (id, decision) => {
    try {
      await apiRequest(`/approvals/${id}/${decision}`, { method: 'POST' });
      notify(`Approval ${decision}d`);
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
        title="Approvals"
        subtitle="Human review queue from the runtime gateway."
        action={
          <div className="status-pill status-pill--amber">
            {state.data?.total || 0} pending requests
          </div>
        }
      />

      <ApiState {...state} empty={!items.length} emptyText="The approval queue is clear.">
        <div className="approval-list">
          {items.map((item) => (
            <div key={item.id} className="panel approval-card">
              <div className="approval-body">
                <div className="approval-icon">
                  <Clock3 size={18} />
                </div>
                <div className="min-w-0">
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
                    <h3 className="agent-card-name">{item.reason}</h3>
                    <Risk level="HIGH" />
                  </div>
                  <div className="feed-item-sub" style={{ marginTop: 6 }}>
                    Agent <span className="font-mono">{item.agent_id}</span> · expires{' '}
                    <span className="font-mono tabular-nums">
                      {new Date(item.expires_at).toLocaleString()}
                    </span>
                  </div>
                  <p className="agent-card-id tabular-nums" style={{ marginTop: 8 }}>
                    Approval ID: {item.id}
                  </p>
                </div>
              </div>

              <div className="approval-actions">
                <button
                  type="button"
                  onClick={() => review(item.id, 'reject')}
                  className="btn-danger btn-sm"
                >
                  <X size={14} />
                  Reject
                </button>
                <button
                  type="button"
                  onClick={() => review(item.id, 'approve')}
                  className="btn-success btn-sm"
                >
                  <Check size={14} />
                  Approve
                </button>
              </div>
            </div>
          ))}
        </div>
      </ApiState>
    </>
  );
}
