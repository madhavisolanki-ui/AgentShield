import React from 'react';
import { Activity, AlertTriangle, ArrowRight, Ban, CheckCircle2, Clock3 } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { apiRequest } from '../services/backend';
import { ApiState, useApi } from '../hooks/useApi';
import { Badge, SectionTitle, StatCard } from '../components/ui';

export default function Dashboard() {
  const summary = useApi(() => apiRequest('/dashboard/summary'));
  const activity = useApi(() => apiRequest('/dashboard/activity'));
  const audits = useApi(() => apiRequest('/audit-logs?page=1&page_size=6'));
  const policies = useApi(() => apiRequest('/policies?page_size=1'));
  const runs = useApi(() => apiRequest('/attacks/runs?page_size=1'));

  const rows = activity.data || [];
  const auditRows = audits.data?.items || [];
  const blockedCount =
    summary.data?.blocked_actions ?? rows.filter((r) => r.decision === 'BLOCK').length;

  const chart = rows
    .reduce((acc, row) => {
      const key = new Date(row.created_at).toLocaleTimeString([], { hour: '2-digit' });
      let item = acc.find((x) => x.time === key);
      if (!item) {
        item = { time: key, allowed: 0, blocked: 0, approval: 0 };
        acc.push(item);
      }
      if (row.decision === 'ALLOW') item.allowed++;
      else if (row.decision === 'BLOCK') item.blocked++;
      else item.approval++;
      return acc;
    }, [])
    .slice(-8);

  const steps = [
    { label: 'Register your first AI agent', to: '/app/agents', done: (summary.data?.agents || 0) > 0 },
    { label: 'Configure tools and permissions', to: '/app/policies', done: (summary.data?.agents || 0) > 0 && (policies.data?.total || 0) > 0 },
    { label: 'Create your first security policy', to: '/app/policies', done: (policies.data?.total || 0) > 0 },
    { label: 'Run an adversarial security test', to: '/app/attack-lab', done: (runs.data?.total || 0) > 0 },
    { label: 'Review runtime decisions', to: '/app/runtime', done: rows.length > 0 },
  ];
  const complete = steps.filter((s) => s.done).length;

  return (
    <>
      <div className="page-hero">
        <div className="min-w-0">
          <div className="hero-eyebrow">
            <span className="hero-eyebrow-dot" />
            Security overview
          </div>
          <h1 className="page-title">Workspace overview</h1>
          <p className="page-subtitle">
            Monitor your AI agents and security enforcement activity.
          </p>
        </div>
        <Link to="/app/agents" className="btn-primary shrink-0">
          Register agent
        </Link>
      </div>

      <div className="panel onboarding-card">
        <div className="onboarding-header">
          <div>
            <h2 className="onboarding-title">Welcome to AgentShield</h2>
            <p className="onboarding-sub">
              Complete these steps to secure your first AI agent.
            </p>
          </div>
          <div className="onboarding-progress">
            {complete}/{steps.length} complete
          </div>
        </div>
        <div className="onboarding-grid">
          {steps.map((step) => (
            <Link key={step.label} to={step.to} className="onboarding-step">
              <div className="onboarding-step-row">
                {step.done ? (
                  <CheckCircle2
                    size={16}
                    className="shrink-0"
                    style={{ color: 'var(--color-allow)', marginTop: 2 }}
                  />
                ) : (
                  <span className="onboarding-step-dot">•</span>
                )}
                <span className={`onboarding-step-text ${step.done ? 'is-done' : ''}`}>
                  {step.label}
                </span>
              </div>
              <ArrowRight size={14} className="onboarding-step-arrow" />
            </Link>
          ))}
        </div>
      </div>

      {summary.loading || summary.error ? (
        <ApiState {...summary} />
      ) : (
        <div className="kpi-grid">
          <StatCard
            label="Registered Agents"
            value={summary.data.agents}
            hint="Live count"
            icon={Activity}
          />
          <StatCard
            label="Tool Calls"
            value={summary.data.tool_calls}
            hint="Persisted events"
            icon={AlertTriangle}
            accent="amber"
          />
          <StatCard
            label="Blocked Actions"
            value={blockedCount}
            hint="Policy enforced"
            icon={Ban}
            accent="red"
          />
          <StatCard
            label="Pending Approvals"
            value={summary.data.pending_approvals}
            hint="Needs attention"
            icon={Clock3}
            accent="green"
          />
        </div>
      )}

      <div className="split-grid">
        <div className="panel panel-padded min-w-0">
          <SectionTitle
            title="Security activity"
            subtitle="Decisions recorded by the security gateway"
          />
          <ApiState
            {...activity}
            empty={!rows.length}
            emptyText="No runtime activity recorded yet. Once your agent makes protected tool calls, decisions will appear here."
          >
            <div className="chart-box">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chart}>
                  <defs>
                    <linearGradient id="dashAllow" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#22C55E" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#22C55E" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="dashBlock" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#EF4444" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#EF4444" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#26364C" strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="time"
                    tick={{ fill: '#A8B6C9', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: '#A8B6C9', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    allowDecimals={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#101D30',
                      border: '1px solid #26364C',
                      borderRadius: '10px',
                      color: '#F1F5F9',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="allowed"
                    name="Allowed"
                    stroke="#22C55E"
                    strokeWidth={2}
                    fill="url(#dashAllow)"
                  />
                  <Area
                    type="monotone"
                    dataKey="blocked"
                    name="Blocked"
                    stroke="#EF4444"
                    strokeWidth={2}
                    fill="url(#dashBlock)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </ApiState>
        </div>

        <div className="panel panel-padded min-w-0">
          <SectionTitle title="Recent runtime events" subtitle="Newest gateway decisions" />
          <ApiState
            {...activity}
            empty={!rows.length}
            emptyText="No runtime activity recorded yet."
          >
            <div className="feed-list">
              {rows.slice(0, 6).map((row) => (
                <div key={row.id} className="feed-item">
                  <div className="min-w-0">
                    <div className="feed-item-title truncate">{row.tool_name}</div>
                    <div className="feed-item-sub truncate">{row.action}</div>
                  </div>
                  <div className="shrink-0">
                    <Badge tone={row.decision}>{row.decision}</Badge>
                  </div>
                </div>
              ))}
            </div>
          </ApiState>
        </div>
      </div>

      <div className="panel panel-padded" style={{ marginTop: 20 }}>
        <SectionTitle
          title="Recent audit events"
          subtitle="Latest persisted security audit trail"
          action={
            <Link to="/app/audit-logs" className="btn-secondary btn-sm">
              View all logs
            </Link>
          }
        />
        <ApiState
          {...audits}
          empty={!auditRows.length}
          emptyText="No audit events recorded yet."
        >
          <div className="feed-list">
            {auditRows.slice(0, 5).map((ev) => (
              <div key={ev.id} className="feed-item">
                <div className="min-w-0">
                  <div className="feed-item-title truncate">{ev.event_type}</div>
                  <div className="feed-item-sub truncate">
                    {ev.resource_type} · {ev.agent_id || 'Workspace'}
                  </div>
                </div>
                <span
                  className="font-mono tabular-nums shrink-0"
                  style={{ fontSize: 12, color: 'var(--text-muted)' }}
                >
                  {new Date(ev.created_at).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </ApiState>
      </div>
    </>
  );
}
