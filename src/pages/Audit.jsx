import React from 'react';
import { Download } from 'lucide-react';
import { apiRequest } from '../services/backend';
import { ApiState, useApi } from '../hooks/useApi';
import { SearchBox, SectionTitle } from '../components/ui';

export default function Audit() {
  const [q, setQ] = React.useState('');
  const [page, setPage] = React.useState(1);
  const state = useApi(() => apiRequest(`/audit-logs?page=${page}&page_size=50`), [page]);

  const rows = (state.data?.items || []).filter((x) =>
    JSON.stringify(x).toLowerCase().includes(q.toLowerCase())
  );

  const exportLogs = () => {
    const blob = new Blob([JSON.stringify(rows, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'agentshield-audit-logs.json';
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <>
      <SectionTitle
        title="Audit logs"
        subtitle="Persisted security events from your organization."
        action={
          <button type="button" onClick={exportLogs} className="btn-secondary">
            <Download size={14} />
            Export page
          </button>
        }
      />

      <div className="panel panel-overflow-hidden">
        <div className="table-toolbar">
          <SearchBox value={q} onChange={setQ} placeholder="Search audit events..." />
        </div>

        <ApiState {...state} empty={!rows.length} emptyText="No audit events match your search.">
          <div tabIndex={0} role="region" aria-label="Audit logs table" className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  {['Event', 'Agent', 'Resource', 'Details', 'Timestamp'].map((x) => (
                    <th key={x}>{x}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((x) => (
                  <tr key={x.id}>
                    <td>
                      <div className="agent-card-name">{x.event_type}</div>
                      <div className="agent-card-id tabular-nums">{x.id}</div>
                    </td>
                    <td className="font-mono" style={{ color: 'var(--text-secondary)' }}>
                      {x.agent_id || '—'}
                    </td>
                    <td style={{ color: 'var(--text-secondary)' }}>{x.resource_type}</td>
                    <td>
                      <pre className="code-preview">{JSON.stringify(x.details)}</pre>
                    </td>
                    <td className="font-mono tabular-nums" style={{ color: 'var(--text-muted)' }}>
                      {new Date(x.created_at).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {state.data && (
            <div className="table-footer">
              <span className="font-mono tabular-nums">{state.data.total} events</span>
              <div className="pagination-group">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage(page - 1)}
                  className="btn-secondary btn-sm"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={page * state.data.page_size >= state.data.total}
                  onClick={() => setPage(page + 1)}
                  className="btn-secondary btn-sm"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </ApiState>
      </div>
    </>
  );
}
