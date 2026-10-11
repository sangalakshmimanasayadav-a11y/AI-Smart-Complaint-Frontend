import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { useAuth, getDashboardPath } from '../context/AuthContext';
import api from '../services/api';
import BrandLogo from './BrandLogo';

const roleLinks = {
  USER: [
    ['Dashboard', '/user'],
    ['Community', '/community'],
    ['Submit complaint', '/submit'],
    ['My complaints', '/my-complaints']
  ],
  ADMIN: [
    ['Dashboard', '/admin'],
    ['Complaints', '/admin/complaints'],
    ['Users', '/admin/users'],
    ['Departments', '/admin/departments'],
    ['Community moderation', '/admin/community-moderation']
  ],
  STAFF: [
    ['Dashboard', '/staff'],
    ['Assigned complaints', '/staff/complaints'],
    ['Community', '/community']
  ]
};

const pageTitles = [
  [/^\/user$/, 'Dashboard'],
  [/^\/submit$/, 'Submit complaint'],
  [/^\/my-complaints$/, 'My complaints'],
  [/^\/community$/, 'Community complaints'],
  [/^\/community\/complaints\/\d+$/, 'Community discussion'],
  [/^\/admin$/, 'Admin dashboard'],
  [/^\/admin\/complaints$/, 'Complaint management'],
  [/^\/admin\/users$/, 'Users and staff'],
  [/^\/admin\/departments$/, 'Departments'],
  [/^\/admin\/community-moderation$/, 'Community moderation'],
  [/^\/staff$/, 'Staff dashboard'],
  [/^\/staff\/complaints$/, 'Assigned complaints']
];

function getNavIcon(label) {
  if (label === 'Dashboard') return '⌂';
  if (label === 'Submit complaint') return '＋';
  if (label === 'Users') return '♙';
  if (label === 'Departments') return '▦';
  if (label === 'Community' || label === 'Community moderation') return '◎';
  return '▤';
}

export default function AppLayout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const title = pageTitles.find(([pattern]) => pattern.test(location.pathname))?.[1]
    || (location.pathname.includes('/complaints/') ? 'Complaint details' : 'Workspace');

  const handleLogout = async () => {
    try {
      await api.post('/auth/logout');
    } catch (error) {
      console.error('Could not end the server session', error);
    } finally {
      logout();
      navigate('/login');
    }
  };

  return (
    <div className={`app-shell${collapsed ? ' app-shell--collapsed' : ''}${mobileOpen ? ' app-shell--mobile-open' : ''}`}>
      {mobileOpen && <button type="button" className="app-sidebar-backdrop" onClick={() => setMobileOpen(false)} aria-label="Close navigation" />}
      <aside className="app-sidebar">
        <div className="app-sidebar-brand">
          <Link
            to={getDashboardPath(user?.role)}
            className="app-brand-link"
            aria-label="ComplaintDesk home"
            title={collapsed ? 'ComplaintDesk' : undefined}
          >
            <BrandLogo variant={collapsed ? 'icon' : 'full'} />
          </Link>
          <button
            type="button"
            className="app-sidebar-collapse"
            onClick={() => setCollapsed((value) => !value)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? '›' : '‹'}
          </button>
        </div>
        <p className="app-sidebar-section-label">{!collapsed && 'WORKSPACE'}</p>
        <nav className="app-sidebar-nav" aria-label="Main navigation">
          {(roleLinks[user?.role] || []).map(([label, path]) => (
            <NavLink
              key={path}
              to={path}
              end
              onClick={() => setMobileOpen(false)}
              title={collapsed ? label : undefined}
            >
              <span className="app-nav-icon" aria-hidden="true">{getNavIcon(label)}</span>
              {!collapsed && <span>{label}</span>}
            </NavLink>
          ))}
        </nav>
        <div className="app-sidebar-spacer" />
        <div className="app-sidebar-profile">
          <span className="app-user-avatar" aria-hidden="true">{user?.fullName?.trim()?.charAt(0)?.toUpperCase() || 'U'}</span>
          {!collapsed && (
            <span className="app-user-details">
              <strong>{user?.fullName || 'Account'}</strong>
              <small>{user?.role || 'User'}</small>
            </span>
          )}
        </div>
        <button className="app-sidebar-logout" type="button" onClick={handleLogout} title={collapsed ? 'Log out' : undefined}>
          <span className="app-nav-icon" aria-hidden="true">↪</span>
          {!collapsed && <span>Log out</span>}
        </button>
      </aside>
      <div className="app-main">
        <header className="app-topbar">
          <div className="app-topbar-title">
            <button className="app-mobile-menu" type="button" onClick={() => setMobileOpen(true)} aria-label="Open navigation">☰</button>
            <div>
              <p>Workspace <span aria-hidden="true">/</span> {user?.role ? user.role.toLowerCase() : 'account'}</p>
              <h1>{title}</h1>
            </div>
          </div>
          <div className="app-topbar-actions">
            {user?.role === 'USER' && (
              <Link className="primary-btn app-create-complaint" to="/submit"><span aria-hidden="true">＋</span> New complaint</Link>
            )}
            <details className="app-account-menu">
              <summary>
                <span className="app-user-avatar" aria-hidden="true">{user?.fullName?.trim()?.charAt(0)?.toUpperCase() || 'U'}</span>
                <span><strong>{user?.fullName || 'Account'}</strong><small>{user?.role || 'User'}</small></span>
                <span className="app-account-chevron" aria-hidden="true">⌄</span>
              </summary>
              <div className="app-account-popover">
                <strong>{user?.fullName || 'Account'}</strong>
                <span>{user?.role || 'User'} workspace</span>
                <button type="button" onClick={handleLogout}>Log out</button>
              </div>
            </details>
          </div>
        </header>
        <main className="app-content">{children}</main>
      </div>
    </div>
  );
}
