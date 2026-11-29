import React from 'react';
import { Filter } from 'lucide-react';
import { apiRequest } from '../services/backend';
import { ApiState, useApi } from '../hooks/useApi';
import { Badge, Risk, SectionTitle } from '../components/ui';

export default function Runtime() {
  const [filter, setFilter] = React.useState('ALL');
  const [page, setPage] = React.useState(1);
  const state = useApi(() => apiRequest(`/runtime/events?page=${page}&page_size=25`), [page]);
  const rows = (state.data?.items || []).filter((x) => filter === 'ALL' || x.decision === filter);

  return (
    <>
      <SectionTitle
        title="Runtime monitor"
        subtitle="Live tool calls evaluated by the independent gateway."
        action={
          <div className="status-pill status-pill--live">
            <span className="status-dot-green animate-pulse" />
            <span>Live API</span>
          </div>
        }
      />

      <div className="panel panel-overflow-hidden">
        <div className="table-toolbar">
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              marginRight: 4,
              fontSize: 12,
              fontWeight: 500,
              color: 'var(--text-secondary)',
            }}
          >
            <Filter size={14} />
            <span>Decision</span>
          </div>
          {['ALL', 'ALLOW', 'BLOCK', 'REQUIRE_APPROVAL'].map((x) => {
            const active = filter === x;
            return (
              <button
                key={x}
                type="button"
                onClick={() => setFilter(x)}
                className={`${active ? 'btn-primary' : 'btn-secondary'} btn-sm`}
              >
                {x === 'REQUIRE_APPROVAL' ? 'APPROVAL' : x}
              </button>
            );
          })}
        </div>

        <ApiState {...state} empty={!rows.length} emptyText="No runtime events recorded yet.">
          <div tabIndex={0} role="region" aria-label="Runtime events table" className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  {['Agent', 'Tool', 'Action', 'Decision', 'Risk', 'Timestamp'].map((x) => (
                    <th key={x}>{x}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((x) => (
                  <tr key={x.id}>
                    <td className="font-mono" style={{ color: 'var(--text-secondary)' }}>
                      {x.agent_id}
                    </td>
                    <td className="font-mono" style={{ fontWeight: 600 }}>
                      {x.tool_name}
                    </td>
                    <td style={{ color: 'var(--text-secondary)' }}>{x.action}</td>
                    <td>
                      <Badge tone={x.decision}>{x.decision}</Badge>
                    </td>
                    <td>
                      <Risk level={x.risk_level || 'LOW'} />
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
              <span className="font-mono tabular-nums">{state.data.total} total events</span>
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
