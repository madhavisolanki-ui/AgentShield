import React, { useEffect } from 'react';
import { ArrowUpRight, ChevronDown, Search, ShieldAlert, X } from 'lucide-react';

export function Badge({ children, tone = 'neutral' }) {
  const cls =
    tone === 'ALLOW'
      ? 'badge--allow'
      : tone === 'BLOCK' || tone === 'CRITICAL' || tone === 'FAIL'
      ? 'badge--block'
      : tone === 'REQUIRE_APPROVAL'
      ? 'badge--approval'
      : tone === 'active'
      ? 'badge--active'
      : tone === 'paused'
      ? 'badge--paused'
      : '';

  return <span className={`badge ${cls}`}>{children}</span>;
}

export function Risk({ level = 'LOW' }) {
  const normalized = String(level).toLowerCase();
  return (
    <span className={`risk-pill risk-${normalized}`}>
      <span className="risk-dot" />
      <span>{normalized}</span>
    </span>
  );
}

export function SectionTitle({ title, subtitle, action }) {
  return (
    <div className="section-header">
      <div className="section-header-main">
        <h2 className="section-title">{title}</h2>
        {subtitle && <p className="section-subtitle">{subtitle}</p>}
      </div>
      {action && <div className="section-action">{action}</div>}
    </div>
  );
}

export function EmptyState({ icon: Icon = ShieldAlert, title, text }) {
  return (
    <div className="panel-muted state-box">
      <div className="agent-icon-box">
        <Icon size={20} />
      </div>
      <h3 className="agent-card-name">{title}</h3>
      <p className="section-subtitle">{text}</p>
    </div>
  );
}

export function Modal({ title, onClose, children }) {
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="panel modal-card">
        <div className="modal-header">
          <h2 className="modal-title">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="btn-icon"
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}

export function Select({ value, onChange, children, className = '' }) {
  return (
    <div className={`select-wrap ${className}`}>
      <select value={value} onChange={onChange} className="input">
        {children}
      </select>
      <ChevronDown size={16} className="select-chevron" />
    </div>
  );
}

export function SearchBox({ value, onChange, placeholder = 'Search...' }) {
  return (
    <div className="search-wrap">
      <Search size={15} className="search-icon" />
      <input
        className="input"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
    </div>
  );
}

export function StatCard({ label, value, hint, icon: Icon, accent = 'blue' }) {
  return (
    <div className="panel stat-card">
      <div className="stat-card-top">
        <span className="stat-card-label truncate">{label}</span>
        <span className={`stat-card-icon stat-card-icon--${accent}`}>
          <Icon size={16} />
        </span>
      </div>
      <div className="stat-card-bottom">
        <span className="stat-card-value">{value}</span>
        {hint && <span className="stat-card-hint truncate">{hint}</span>}
      </div>
    </div>
  );
}

export function ActivityTable({ rows, onRow }) {
  return (
    <div tabIndex={0} role="region" aria-label="Runtime activity table" className="table-scroll">
      <table className="data-table">
        <thead>
          <tr>
            {['Agent', 'Tool / action', 'Decision', 'Risk', 'Time', ''].map((h, i) => (
              <th key={i}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.id}
              onClick={() => onRow?.(row)}
              style={{ cursor: onRow ? 'pointer' : 'default' }}
            >
              <td>
                <div className="agent-card-name">{row.agent}</div>
                <div className="agent-card-id tabular-nums">{row.id}</div>
              </td>
              <td>
                <div className="feed-item-title">{row.tool}</div>
                <div className="feed-item-sub">{row.action}</div>
              </td>
              <td>
                <Badge tone={row.decision}>
                  {row.decision === 'REQUIRE_APPROVAL' ? 'APPROVAL' : row.decision}
                </Badge>
              </td>
              <td>
                <Risk level={row.risk} />
              </td>
              <td className="font-mono tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                {row.time}
              </td>
              <td style={{ textAlign: 'right', color: 'var(--text-muted)' }}>
                <ArrowUpRight size={15} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ConfirmButton({
  children,
  onClick,
  tone = 'primary',
  type,
  disabled = false,
  className = '',
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`${tone === 'primary' ? 'btn-primary' : 'btn-secondary'} ${className}`}
    >
      {children}
    </button>
  );
}
