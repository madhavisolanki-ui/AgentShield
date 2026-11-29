import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  Bell,
  Bot,
  ChevronDown,
  FileClock,
  FlaskConical,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings2,
  Shield,
  ShieldCheck,
  SlidersHorizontal,
  UserCog,
  X,
} from 'lucide-react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { apiRequest } from '../services/backend';

const nav = [
  { label: 'Overview', path: '/app/overview', icon: LayoutDashboard },
  { label: 'AI Agents', path: '/app/agents', icon: Bot },
  { label: 'Security Policies', path: '/app/policies', icon: SlidersHorizontal },
  { label: 'Attack Testing Lab', path: '/app/attack-lab', icon: FlaskConical },
  { label: 'Runtime Monitor', path: '/app/runtime', icon: Activity },
  { label: 'Audit Logs', path: '/app/audit-logs', icon: FileClock },
  { label: 'Approvals', path: '/app/approvals', icon: ShieldCheck },
];

export default function AppLayout({ children }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [me, setMe] = useState(null);
  const [quickSearch, setQuickSearch] = useState('');
  const searchRef = useRef(null);
  const profileRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    apiRequest('/auth/me').then(setMe).catch(() => {});
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchRef.current?.focus();
      }
      if (e.key === 'Escape') {
        setProfileOpen(false);
        setMobile(false);
      }
    };
    const onClickOutside = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onClickOutside);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onClickOutside);
    };
  }, []);

  const current =
    nav.find((n) => n.path === location.pathname)?.label ||
    (location.pathname.startsWith('/app/agents/') ? 'Agent details' : 'Settings');

  const logout = () => {
    localStorage.removeItem('agentshield_access_token');
    navigate('/login', { replace: true });
  };

  const handleQuickJump = (e) => {
    if (e.key !== 'Enter' || !quickSearch.trim()) return;
    const term = quickSearch.trim().toLowerCase();
    const match = [...nav, { label: 'Settings', path: '/app/settings' }].find((item) =>
      item.label.toLowerCase().includes(term)
    );
    if (match) {
      navigate(match.path);
      setQuickSearch('');
      searchRef.current?.blur();
    }
  };

  const initials =
    me?.full_name
      ?.split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join('')
      .toUpperCase() ||
    me?.full_name?.slice(0, 2).toUpperCase() ||
    'AM';

  return (
    <div className="app-shell">
      <aside
        className={`sidebar ${mobile ? 'is-open' : ''} ${collapsed ? 'is-collapsed' : ''}`}
        aria-label="Primary navigation"
      >
        <div className="sidebar-brand">
          {collapsed ? (
            <div className="brand-mark">A</div>
          ) : (
            <div className="brand-identity">
              <div className="brand-mark">
                <Shield size={18} />
              </div>
              <div className="min-w-0">
                <div className="brand-title truncate">
                  Agent<span className="brand-wordmark">Shield</span>
                </div>
                <div className="brand-subtitle truncate">Security console</div>
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={() => setMobile(false)}
            className="sidebar-close-btn"
            aria-label="Close navigation"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-nav">
          {!collapsed && <div className="sidebar-section-label">Workspace</div>}
          <div className="sidebar-nav-list">
            {nav.map(({ label, path, icon: Icon }) => (
              <NavLink
                to={path}
                key={path}
                title={collapsed ? label : undefined}
                onClick={() => setMobile(false)}
                className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
              >
                <Icon size={17} />
                {!collapsed && <span className="truncate">{label}</span>}
              </NavLink>
            ))}
          </div>

          <div className="sidebar-divider" />

          <NavLink
            to="/app/settings"
            title={collapsed ? 'Settings' : undefined}
            onClick={() => setMobile(false)}
            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
          >
            <Settings2 size={17} />
            {!collapsed && <span className="truncate">Settings</span>}
          </NavLink>
        </nav>

        {!collapsed && (
          <div className="sidebar-status">
            <div className="sidebar-status-title">
              <span className="sidebar-status-dot" />
              <span className="truncate">AgentShield workspace</span>
            </div>
            <div className="sidebar-status-desc">Independent policy enforcement console</div>
          </div>
        )}
      </aside>

      <div
        className={`mobile-backdrop ${mobile ? 'is-open' : ''}`}
        onClick={() => setMobile(false)}
      />

      <main className="main-surface">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              onClick={() => setMobile(true)}
              className="topbar-icon-btn topbar-mobile-btn"
              aria-label="Open navigation"
            >
              <Menu size={20} />
            </button>
            <button
              type="button"
              onClick={() => setCollapsed(!collapsed)}
              className="topbar-icon-btn topbar-collapse-btn"
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
            </button>

            <div className="topbar-breadcrumb">
              <span className="topbar-breadcrumb-root">Workspace</span>
              <span className="topbar-breadcrumb-sep">/</span>
              <span className="topbar-breadcrumb-current truncate">{current}</span>
            </div>
          </div>

          <div className="topbar-actions">
            <div className="topbar-search">
              <Search size={15} className="topbar-search-icon" />
              <input
                ref={searchRef}
                value={quickSearch}
                onChange={(e) => setQuickSearch(e.target.value)}
                onKeyDown={handleQuickJump}
                className="topbar-search-input"
                placeholder="Jump to page..."
                aria-label="Quick navigation search"
              />
              <kbd className="topbar-kbd">⌘K</kbd>
            </div>

            <button
              type="button"
              onClick={() => navigate('/app/approvals')}
              className="topbar-icon-btn topbar-bell"
              aria-label="View pending approvals"
            >
              <Bell size={18} />
              <span className="topbar-bell-dot" />
            </button>

            <div ref={profileRef} className="topbar-profile-wrap">
              <button
                type="button"
                onClick={() => setProfileOpen((v) => !v)}
                className="topbar-profile-btn"
                aria-expanded={profileOpen}
                aria-haspopup="menu"
              >
                <div className="avatar">{initials}</div>
                <div className="profile-meta">
                  <div className="profile-name truncate">{me?.full_name || 'Account'}</div>
                  <div className="profile-email truncate">{me?.email || 'Security admin'}</div>
                </div>
                <ChevronDown size={14} className="profile-chevron" />
              </button>

              {profileOpen && (
                <div role="menu" className="profile-menu">
                  <div className="profile-menu-header">
                    <div className="profile-name truncate">{me?.full_name || 'Account'}</div>
                    <div className="profile-email truncate">{me?.email || 'Security admin'}</div>
                  </div>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setProfileOpen(false);
                      navigate('/app/settings');
                    }}
                    className="profile-menu-item"
                  >
                    <UserCog size={14} />
                    <span>Account settings</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={logout}
                    className="profile-menu-item profile-menu-item--danger"
                  >
                    <LogOut size={14} />
                    <span>Sign out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <div className="main-container">{children}</div>
      </main>
    </div>
  );
}
