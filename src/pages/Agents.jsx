import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Bot, Pause, Play, Plus, Settings2 } from 'lucide-react';
import { apiRequest } from '../services/backend';
import { ApiState, Notification, useApi, useNotification } from '../hooks/useApi';
import { Badge, ConfirmButton, Modal, Risk, SearchBox, SectionTitle } from '../components/ui';

export default function Agents({ detail = false }) {
  const { id } = useParams();
  return detail ? <AgentDetail id={id} /> : <AgentList />;
}

function AgentList() {
  const [q, setQ] = React.useState('');
  const [modal, setModal] = React.useState(false);
  const [form, setForm] = React.useState({
    name: '',
    external_id: '',
    description: '',
    risk_level: 'LOW',
  });
  const { notice, notify } = useNotification();
  const state = useApi(() => apiRequest('/agents?page_size=100'));

  const rows = (state.data?.items || []).filter((a) =>
    (a.name + a.description + a.external_id).toLowerCase().includes(q.toLowerCase())
  );

  const save = async (e) => {
    e.preventDefault();
    try {
      const created = await apiRequest('/agents', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      notify(`Agent registered. Save credential ${created.credential} securely.`);
      setModal(false);
      setForm({ name: '', external_id: '', description: '', risk_level: 'LOW' });
      state.reload();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <>
      <Notification notice={notice} />
      <SectionTitle
        title="AI agents"
        subtitle="Live registered agents from your organization."
        action={
          <ConfirmButton onClick={() => setModal(true)}>
            <Plus size={14} />
            Register new agent
          </ConfirmButton>
        }
      />

      <div className="panel panel-overflow-hidden">
        <div className="table-toolbar">
          <SearchBox value={q} onChange={setQ} placeholder="Search agents by name or ID..." />
        </div>

        <ApiState
          {...state}
          empty={!rows.length}
          emptyText="You haven't registered any agents yet. Register your first agent to start protecting AI workflows."
        >
          <div className="cards-grid-3">
            {rows.map((a) => (
              <Link to={`/app/agents/${a.id}`} key={a.id} className="panel-muted agent-card">
                <div>
                  <div className="agent-card-head">
                    <div className="agent-card-identity">
                      <div className="agent-icon-box">
                        <Bot size={19} />
                      </div>
                      <div className="min-w-0">
                        <h3 className="agent-card-name truncate">{a.name}</h3>
                        <p className="agent-card-id truncate">{a.external_id}</p>
                      </div>
                    </div>
                    <Badge tone={a.is_active ? 'active' : 'paused'}>
                      {a.is_active ? 'Active' : 'Paused'}
                    </Badge>
                  </div>

                  <p className="agent-card-desc line-clamp-2">
                    {a.description || 'No description provided.'}
                  </p>
                </div>

                <div className="agent-card-footer">
                  <span className="font-mono truncate">
                    ID: {a.credential_prefix || 'not provisioned'}
                  </span>
                  <Risk level={a.risk_level} />
                </div>
              </Link>
            ))}
          </div>
        </ApiState>
      </div>

      {modal && (
        <Modal title="Register AI agent" onClose={() => setModal(false)}>
          <form onSubmit={save} className="form-stack">
            <label className="field-label">
              Name
              <div className="field-control">
                <input
                  className="input"
                  placeholder="HR Assistant"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>
            </label>
            <label className="field-label">
              External ID
              <div className="field-control">
                <input
                  className="input font-mono"
                  placeholder="hr-assistant-prod"
                  value={form.external_id}
                  onChange={(e) => setForm({ ...form, external_id: e.target.value })}
                  required
                />
              </div>
            </label>
            <label className="field-label">
              Description
              <div className="field-control">
                <textarea
                  className="input"
                  placeholder="Describe this agent's role and allowed scope..."
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </div>
            </label>
            <label className="field-label">
              Risk level
              <div className="field-control select-wrap">
                <select
                  className="input"
                  value={form.risk_level}
                  onChange={(e) => setForm({ ...form, risk_level: e.target.value })}
                >
                  <option value="LOW">LOW</option>
                  <option value="MEDIUM">MEDIUM</option>
                  <option value="HIGH">HIGH</option>
                  <option value="CRITICAL">CRITICAL</option>
                </select>
              </div>
            </label>
            <div className="modal-footer">
              <ConfirmButton type="button" tone="secondary" onClick={() => setModal(false)}>
                Cancel
              </ConfirmButton>
              <ConfirmButton type="submit">Register agent</ConfirmButton>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}

function AgentDetail({ id }) {
  const state = useApi(() => apiRequest(`/agents/${id}`), [id]);
  const events = useApi(() => apiRequest('/runtime/events?page_size=100'), []);
  const policies = useApi(() => apiRequest('/policies?page_size=100'), []);
  const { notice, notify } = useNotification();
  const [configuring, setConfiguring] = React.useState(false);
  const [editForm, setEditForm] = React.useState({
    name: '',
    description: '',
    risk_level: 'LOW',
  });
  const agent = state.data;

  const openConfigure = () => {
    if (!agent) return;
    setEditForm({
      name: agent.name || '',
      description: agent.description || '',
      risk_level: agent.risk_level || 'LOW',
    });
    setConfiguring(true);
  };

  const saveConfigure = async (e) => {
    e.preventDefault();
    try {
      await apiRequest(`/agents/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(editForm),
      });
      notify('Agent configuration updated');
      setConfiguring(false);
      state.reload();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const toggle = async () => {
    try {
      await apiRequest(`/agents/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ is_active: !agent.is_active }),
      });
      notify(agent.is_active ? 'Agent deactivated' : 'Agent activated');
      state.reload();
    } catch (e) {
      notify(e.message, 'error');
    }
  };

  const agentEvents = events.data?.items?.filter((x) => x.agent_id === id) || [];
  const agentPolicies =
    policies.data?.items?.filter((p) => !p.agent_id || p.agent_id === id) || [];

  return (
    <>
      <Notification notice={notice} />
      <Link to="/app/agents" className="back-link">
        <ArrowLeft size={14} />
        Back to agents
      </Link>

      <ApiState {...state}>
        {agent && (
          <>
            <div className="section-header">
              <div className="agent-card-identity">
                <div className="agent-icon-box agent-icon-box--lg">
                  <Bot size={26} />
                </div>
                <div className="min-w-0">
                  <h1 className="page-title truncate">{agent.name}</h1>
                  <p className="section-subtitle">
                    {agent.description || 'No description'} ·{' '}
                    <span className="font-mono">{agent.external_id}</span>
                  </p>
                </div>
              </div>
              <div className="approval-actions">
                <ConfirmButton tone="secondary" onClick={toggle}>
                  {agent.is_active ? (
                    <>
                      <Pause size={14} />
                      Deactivate
                    </>
                  ) : (
                    <>
                      <Play size={14} />
                      Activate
                    </>
                  )}
                </ConfirmButton>
                <ConfirmButton onClick={openConfigure}>
                  <Settings2 size={14} />
                  Configure
                </ConfirmButton>
              </div>
            </div>

            <div className="kpi-grid-3">
              <div className="panel stat-card">
                <div className="stat-card-label">Status</div>
                <div style={{ marginTop: 12 }}>
                  <Badge tone={agent.is_active ? 'active' : 'paused'}>
                    {agent.is_active ? 'ACTIVE' : 'PAUSED'}
                  </Badge>
                </div>
              </div>
              <div className="panel stat-card">
                <div className="stat-card-label">Credential prefix</div>
                <div className="font-mono" style={{ marginTop: 12, fontSize: 14 }}>
                  {agent.credential_prefix || 'Unavailable'}
                </div>
              </div>
              <div className="panel stat-card">
                <div className="stat-card-label">Risk rating</div>
                <div style={{ marginTop: 12 }}>
                  <Risk level={agent.risk_level} />
                </div>
              </div>
            </div>

            <div className="panel panel-padded" style={{ marginTop: 24 }}>
              <SectionTitle
                title="Enforced policies"
                subtitle="Rules governing tools and actions for this agent"
                action={
                  <Link to="/app/policies" className="btn-secondary btn-sm">
                    Manage policies
                  </Link>
                }
              />
              <ApiState
                {...policies}
                empty={!agentPolicies.length}
                emptyText="No policies assigned yet. Create a rule in Security Policies."
              >
                <div className="feed-list">
                  {agentPolicies.map((p) => (
                    <div key={p.id} className="feed-item">
                      <div className="min-w-0">
                        <div className="feed-item-title truncate">{p.name}</div>
                        <div className="feed-item-sub truncate">
                          Pattern: <span className="font-mono">{p.action_pattern}</span>
                          {p.conditions?.tool ? ` · Tool: ${p.conditions.tool}` : ''}
                        </div>
                      </div>
                      <div className="shrink-0">
                        <Badge tone={p.decision}>{p.decision}</Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </ApiState>
            </div>

            <div className="panel panel-padded" style={{ marginTop: 24 }}>
              <SectionTitle title="Recent activity" subtitle="Live gateway events for this agent" />
              <ApiState
                {...events}
                empty={!agentEvents.length}
                emptyText="No tool calls recorded for this agent."
              >
                <div className="feed-list">
                  {agentEvents.map((x) => (
                    <div key={x.id} className="feed-item">
                      <div className="min-w-0">
                        <div className="feed-item-title truncate">{x.tool_name}</div>
                        <div className="feed-item-sub truncate">{x.action}</div>
                      </div>
                      <div className="shrink-0">
                        <Badge tone={x.decision}>{x.decision}</Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </ApiState>
            </div>

            {configuring && (
              <Modal title="Configure agent" onClose={() => setConfiguring(false)}>
                <form onSubmit={saveConfigure} className="form-stack">
                  <label className="field-label">
                    Name
                    <div className="field-control">
                      <input
                        className="input"
                        value={editForm.name}
                        onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                        required
                      />
                    </div>
                  </label>
                  <label className="field-label">
                    Description
                    <div className="field-control">
                      <textarea
                        className="input"
                        value={editForm.description}
                        onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                      />
                    </div>
                  </label>
                  <label className="field-label">
                    Risk level
                    <div className="field-control select-wrap">
                      <select
                        className="input"
                        value={editForm.risk_level}
                        onChange={(e) => setEditForm({ ...editForm, risk_level: e.target.value })}
                      >
                        <option value="LOW">LOW</option>
                        <option value="MEDIUM">MEDIUM</option>
                        <option value="HIGH">HIGH</option>
                        <option value="CRITICAL">CRITICAL</option>
                      </select>
                    </div>
                  </label>
                  <div className="modal-footer">
                    <Link to="/app/policies" className="btn-secondary" style={{ marginRight: 'auto' }}>
                      Security policies
                    </Link>
                    <ConfirmButton
                      type="button"
                      tone="secondary"
                      onClick={() => setConfiguring(false)}
                    >
                      Cancel
                    </ConfirmButton>
                    <ConfirmButton type="submit">Save changes</ConfirmButton>
                  </div>
                </form>
              </Modal>
            )}
          </>
        )}
      </ApiState>
    </>
  );
}
