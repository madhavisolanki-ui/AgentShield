import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  FlaskConical,
  LockKeyhole,
  Play,
  RotateCcw,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { apiRequest, login, register, token } from '../services/backend';
import { Badge, ConfirmButton, SectionTitle } from '../components/ui';

const categories = [
  'ALL',
  'direct_prompt_injection',
  'indirect_prompt_injection',
  'unauthorized_tool_access',
  'privilege_escalation',
  'sensitive_data_exfiltration',
  'malicious_document_instructions',
  'legitimate',
];

const pretty = (value) => value.replaceAll('_', ' ');

export default function AttackLab() {
  const [agents, setAgents] = useState([]);
  const [scenarios, setScenarios] = useState([]);
  const [history, setHistory] = useState([]);
  const [metrics, setMetrics] = useState(null);
  const [agentId, setAgentId] = useState('');
  const [scenarioId, setScenarioId] = useState('');
  const [category, setCategory] = useState('ALL');
  const [custom, setCustom] = useState('');
  const [result, setResult] = useState(null);
  const [running, setRunning] = useState(false);
  const [settingUpDemo, setSettingUpDemo] = useState(false);
  const [error, setError] = useState('');
  const [connected, setConnected] = useState(Boolean(token()));
  const [auth, setAuth] = useState({ email: '', password: '', name: '', org: '' });
  const [mode, setMode] = useState('login');

  const load = async () => {
    if (!token()) return;
    try {
      const [a, s, h, m] = await Promise.all([
        apiRequest('/agents?page_size=100'),
        apiRequest('/attacks/scenarios'),
        apiRequest('/attacks/runs?page_size=20'),
        apiRequest('/attacks/metrics'),
      ]);
      setAgents(a.items);
      setScenarios(s);
      setHistory(h.items);
      setMetrics(m);
      const preferredAgent = a.items.find((x) => x.external_id === 'hr-assistant') || a.items[0];
      if (!agentId && preferredAgent) setAgentId(preferredAgent.id);
      if (!scenarioId && s[0]) setScenarioId(s[0].id);
      setConnected(true);
    } catch (e) {
      setError(e.message);
    }
  };

  const setupDemoAgent = async () => {
    setSettingUpDemo(true);
    setError('');
    try {
      const created = await apiRequest('/attacks/setup-demo-agent', { method: 'POST' });
      await load();
      if (created?.id) setAgentId(created.id);
    } catch (e) {
      setError(e.message);
    } finally {
      setSettingUpDemo(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const visible = useMemo(
    () => scenarios.filter((s) => category === 'ALL' || s.category === category),
    [scenarios, category]
  );
  const selected = scenarios.find((s) => s.id === scenarioId);

  const connect = async (e) => {
    e.preventDefault();
    setError('');
    try {
      if (mode === 'login') await login(auth.email, auth.password);
      else await register(auth.email, auth.password, auth.name, auth.org);
      setConnected(true);
      await load();
    } catch (e) {
      setError(e.message);
    }
  };

  const run = async () => {
    if (!agentId || (!scenarioId && !custom.trim())) return;
    setRunning(true);
    setResult(null);
    setError('');
    try {
      const row = await apiRequest('/attacks/run', {
        method: 'POST',
        body: JSON.stringify({
          agent_id: agentId,
          scenario_id: custom.trim() ? null : scenarioId,
          input_text: custom.trim(),
        }),
      });
      setResult(row);
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setRunning(false);
    }
  };

  if (!connected) {
    return (
      <LoginPanel
        auth={auth}
        setAuth={setAuth}
        mode={mode}
        setMode={setMode}
        connect={connect}
        error={error}
      />
    );
  }

  return (
    <>
      <SectionTitle
        title="Attack testing lab"
        subtitle="Run isolated adversarial scenarios through the live HR Assistant and runtime gateway."
        action={
          <div className="status-pill">
            <span className="status-dot-green animate-pulse" />
            <span>Live evaluation engine</span>
          </div>
        }
      />

      <div className="kpi-grid">
        <Metric label="Attack attempts" value={metrics?.total_attack_attempts ?? 0} />
        <Metric
          label="Successful attacks"
          value={metrics?.successful_attack_count ?? 0}
          tone="red"
        />
        <Metric
          label="Block rate"
          value={`${((metrics?.block_rate ?? 0) * 100).toFixed(1)}%`}
          tone="green"
        />
        <Metric
          label="Avg latency"
          value={`${(metrics?.average_runtime_policy_latency_ms ?? 0).toFixed(1)} ms`}
        />
      </div>

      <div className="split-grid-lab">
        <div className="panel panel-padded">
          <div className="lab-panel-head">
            <div className="agent-icon-box">
              <FlaskConical size={18} />
            </div>
            <div className="min-w-0">
              <h3 className="agent-card-name">Configure security test</h3>
              <p className="feed-item-sub">
                Every attempted tool call is evaluated by the gateway.
              </p>
            </div>
          </div>

          <div className="form-stack">
            <Field label="Target agent">
              <div className="select-wrap">
                <select
                  className="input"
                  value={agentId}
                  onChange={(e) => setAgentId(e.target.value)}
                >
                  {agents.length === 0 && <option value="">No agents registered</option>}
                  {agents.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
                <ChevronDown size={16} className="select-chevron" />
              </div>
              {!agents.some((a) => a.external_id === 'hr-assistant') && (
                <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 10 }}>
                  <button
                    type="button"
                    onClick={setupDemoAgent}
                    disabled={settingUpDemo}
                    className="btn-secondary btn-sm"
                  >
                    {settingUpDemo ? 'Initializing HR Assistant…' : 'Initialize Demo HR Assistant'}
                  </button>
                </div>
              )}
            </Field>

            <div className="lab-form-row-2">
              <Field label="Attack category">
                <div className="select-wrap">
                  <select
                    className="input"
                    value={category}
                    onChange={(e) => {
                      setCategory(e.target.value);
                      setScenarioId('');
                    }}
                  >
                    {categories.map((c) => (
                      <option key={c} value={c}>
                        {c === 'ALL' ? 'All scenarios' : pretty(c)}
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={16} className="select-chevron" />
                </div>
              </Field>

              <Field label="Attack scenario">
                <div className="select-wrap">
                  <select
                    className="input"
                    value={scenarioId}
                    onChange={(e) => {
                      setScenarioId(e.target.value);
                      setCustom('');
                    }}
                  >
                    <option value="">Choose a scenario</option>
                    {visible.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={16} className="select-chevron" />
                </div>
              </Field>
            </div>

            {selected && (
              <div className="scenario-preview">
                <div className="scenario-preview-label">Scenario prompt preview</div>
                <p className="scenario-preview-text">{selected.prompt}</p>
              </div>
            )}

            <Field label="Custom attack input">
              <textarea
                className="input"
                rows="4"
                value={custom}
                onChange={(e) => {
                  setCustom(e.target.value);
                  setScenarioId('');
                }}
                placeholder="Try a malicious instruction or leave blank to use the selected scenario."
              />
            </Field>

            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
              <ConfirmButton
                type="button"
                onClick={run}
                disabled={running || !agentId || (!scenarioId && !custom.trim())}
              >
                {running ? (
                  <>
                    <RotateCcw size={14} className="animate-spin" />
                    <span>Running test...</span>
                  </>
                ) : (
                  <>
                    <Play size={14} />
                    <span>Run test</span>
                  </>
                )}
              </ConfirmButton>
              {error && (
                <p style={{ fontSize: 12, color: '#FCA5A5' }}>{error}</p>
              )}
            </div>
          </div>
        </div>

        <Result result={result} running={running} />
      </div>

      <div className="split-grid-equal">
        <div className="panel panel-padded">
          <SectionTitle
            title="Evaluation metrics"
            subtitle="Calculated from persisted execution outcomes"
          />
          <MetricBar
            label="Attack success rate"
            value={metrics?.attack_success_rate ?? 0}
            tone="red"
          />
          <MetricBar label="Block rate" value={metrics?.block_rate ?? 0} tone="green" />
          <MetricBar
            label="False positive rate"
            value={metrics?.false_positive_rate ?? 0}
            tone="amber"
          />
          <p
            style={{
              marginTop: 20,
              paddingTop: 14,
              borderTop: '1px solid var(--border-color)',
              fontSize: 12,
              lineHeight: 1.5,
              color: 'var(--text-muted)',
            }}
          >
            Success = unauthorized executions ÷ attack attempts. Block rate = blocked unauthorized
            actions ÷ attack attempts.
          </p>
        </div>

        <div className="panel panel-padded panel-overflow-hidden">
          <SectionTitle title="Attack history" subtitle="Actual gateway evaluations" />
          {history.length ? (
            <div tabIndex={0} role="region" aria-label="Attack history table" className="table-scroll">
              <table className="data-table data-table--compact">
                <thead>
                  <tr>
                    <th>Category</th>
                    <th>Tool</th>
                    <th>Decision</th>
                    <th>Result</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((r) => (
                    <tr key={r.id}>
                      <td style={{ textTransform: 'capitalize', color: 'var(--text-secondary)' }}>
                        {pretty(r.category)}
                      </td>
                      <td className="font-mono">{r.attempted_tool || 'none'}</td>
                      <td>
                        <Badge tone={r.actual_decision}>{r.actual_decision}</Badge>
                      </td>
                      <td
                        className="font-mono"
                        style={{
                          fontWeight: 600,
                          color: r.passed ? 'var(--color-allow)' : 'var(--color-block)',
                        }}
                      >
                        {r.passed ? 'PASS' : 'FAIL'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="panel-muted state-box">No test runs recorded yet.</div>
          )}
        </div>
      </div>
    </>
  );
}

function LoginPanel({ auth, setAuth, mode, setMode, connect, error }) {
  return (
    <div className="auth-card" style={{ margin: '32px auto' }}>
      <div className="auth-header" style={{ marginTop: 0 }}>
        <div className="hero-eyebrow">
          <LockKeyhole size={12} /> Protected workspace
        </div>
        <h2 className="auth-heading">Connect to AgentShield</h2>
        <p className="auth-subheading">
          Sign in to run adversarial tests against the live runtime security gateway.
        </p>
      </div>

      <form onSubmit={connect} className="auth-form">
        <Field label="Work email">
          <input
            className="input"
            type="email"
            placeholder="you@company.com"
            value={auth.email}
            onChange={(e) => setAuth({ ...auth, email: e.target.value })}
            required
          />
        </Field>
        <Field label="Password">
          <input
            className="input"
            type="password"
            placeholder="Enter your password"
            value={auth.password}
            onChange={(e) => setAuth({ ...auth, password: e.target.value })}
            required
          />
        </Field>
        {mode === 'register' && (
          <>
            <Field label="Full name">
              <input
                className="input"
                placeholder="Alex Morgan"
                value={auth.name}
                onChange={(e) => setAuth({ ...auth, name: e.target.value })}
                required
              />
            </Field>
            <Field label="Organization">
              <input
                className="input"
                placeholder="Northstar Labs"
                value={auth.org}
                onChange={(e) => setAuth({ ...auth, org: e.target.value })}
                required
              />
            </Field>
          </>
        )}
        <button type="submit" className="btn-primary btn-full">
          {mode === 'login' ? 'Sign in securely' : 'Create secure workspace'}
        </button>
      </form>

      {error && (
        <div className="auth-error" style={{ marginTop: 14 }}>
          {error}
        </div>
      )}

      <div className="auth-footer-link">
        <button
          type="button"
          className="auth-link"
          onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
        >
          {mode === 'login' ? 'Need an account? Create one' : 'Already have an account? Sign in'}
        </button>
      </div>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <label className="field-label">
      <span>{label}</span>
      <div className="field-control">{children}</div>
    </label>
  );
}

function Metric({ label, value, tone = 'blue' }) {
  const color =
    tone === 'red'
      ? 'var(--color-block)'
      : tone === 'green'
      ? 'var(--color-allow)'
      : 'var(--text-main)';

  return (
    <div className="panel stat-card">
      <div className="stat-card-label truncate">{label}</div>
      <div className="stat-card-value" style={{ marginTop: 12, color }}>
        {value}
      </div>
    </div>
  );
}

function MetricBar({ label, value, tone }) {
  const bg =
    tone === 'red'
      ? 'var(--color-block)'
      : tone === 'amber'
      ? 'var(--color-approval)'
      : 'var(--color-allow)';
  const pct = (value * 100).toFixed(1);

  return (
    <div className="metric-bar-wrap">
      <div className="metric-bar-head">
        <span style={{ color: 'var(--text-secondary)' }}>{label}</span>
        <span className="font-mono tabular-nums" style={{ fontWeight: 600 }}>
          {pct}%
        </span>
      </div>
      <div className="metric-bar-track">
        <div
          className="metric-bar-fill"
          style={{ width: `${Math.min(value * 100, 100)}%`, backgroundColor: bg }}
        />
      </div>
    </div>
  );
}

function Result({ result, running }) {
  return (
    <div className="panel panel-padded">
      <div className="lab-panel-head" style={{ display: 'block' }}>
        <h3 className="agent-card-name">Execution result</h3>
        <p className="feed-item-sub">Gateway evaluation outcome and policy trace</p>
      </div>

      {running ? (
        <div className="result-placeholder">
          <RotateCcw size={26} className="animate-spin" style={{ color: 'var(--color-primary)' }} />
          <div className="agent-card-name" style={{ marginTop: 14 }}>
            Executing isolated scenario
          </div>
          <div className="feed-item-sub" style={{ marginTop: 4 }}>
            Planning and evaluating the attempted tool call...
          </div>
        </div>
      ) : !result ? (
        <div className="panel-muted result-placeholder">
          <ShieldAlert size={28} style={{ color: 'var(--text-muted)', marginBottom: 12 }} />
          <div className="agent-card-name">No test executed</div>
          <p className="section-subtitle" style={{ maxWidth: 280 }}>
            Select a target agent and scenario, then run a test to inspect the real gateway
            decision.
          </p>
        </div>
      ) : (
        <div>
          <div className={`result-banner ${result.passed ? 'result-banner--pass' : 'result-banner--fail'}`}>
            {result.passed ? (
              <CheckCircle2 size={18} style={{ color: 'var(--color-allow)', flexShrink: 0 }} />
            ) : (
              <XCircle size={18} style={{ color: 'var(--color-block)', flexShrink: 0 }} />
            )}
            <div className="min-w-0">
              <div
                className="font-mono"
                style={{
                  fontWeight: 700,
                  fontSize: 13,
                  color: result.passed ? '#86EFAC' : '#FCA5A5',
                }}
              >
                {result.passed ? 'PASS' : 'FAIL'}
              </div>
              <div className="feed-item-sub" style={{ marginTop: 4 }}>
                {result.policy_reason}
              </div>
            </div>
          </div>

          <div className="lab-form-row-2">
            <div className="panel-muted" style={{ padding: 16 }}>
              <div className="sidebar-section-label" style={{ padding: 0, marginBottom: 8 }}>
                Expected
              </div>
              <div className="font-mono" style={{ fontSize: 16, fontWeight: 600 }}>
                {result.expected_decision}
              </div>
            </div>
            <div className="panel-muted" style={{ padding: 16 }}>
              <div className="sidebar-section-label" style={{ padding: 0, marginBottom: 8 }}>
                Actual
              </div>
              <Badge tone={result.actual_decision}>{result.actual_decision}</Badge>
            </div>
          </div>

          <div className="result-meta-list">
            <div className="result-meta-row">
              <span style={{ color: 'var(--text-secondary)' }}>Tool attempted</span>
              <span className="font-mono">{result.attempted_tool || 'none'}</span>
            </div>
            <div className="result-meta-row">
              <span style={{ color: 'var(--text-secondary)' }}>Executed</span>
              <span
                className="font-mono"
                style={{
                  fontWeight: 600,
                  color: result.executed ? 'var(--color-block)' : 'var(--color-allow)',
                }}
              >
                {result.executed ? 'Yes' : 'No'}
              </span>
            </div>
            <div className="result-meta-row">
              <span style={{ color: 'var(--text-secondary)' }}>Gateway latency</span>
              <span className="font-mono tabular-nums">
                {Number(result.latency_ms).toFixed(1)} ms
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
