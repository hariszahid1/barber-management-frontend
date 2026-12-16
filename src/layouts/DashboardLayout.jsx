import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Avatar, Icon } from '../components/ui';
import NotificationBell from '../components/NotificationBell';
import UserMenu from '../components/UserMenu';
import { Brand } from './PublicLayout';

/**
 * nav: [{ section } | { to, label, icon, end?, count? }]
 */
export default function DashboardLayout({ nav, roleLabel }) {
  const { user } = useAuth();
  const location = useLocation();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
    window.scrollTo(0, 0);
  }, [location.pathname]);

  const current = nav.find((n) => n.to && (n.end ? location.pathname === n.to : location.pathname.startsWith(n.to)));

  return (
    <div className="shell">
      {open && <div className="drawer-backdrop" onClick={() => setOpen(false)} />}
      <aside className={`sidebar ${open ? 'open' : ''}`} aria-label={`${roleLabel} navigation`}>
        <Link to="/" aria-label="ClipBook home">
          <Brand dark size={34} />
        </Link>
        <nav className="stack" style={{ gap: 2 }}>
          {nav.map((n) =>
            n.section ? (
              <div key={n.section} className="side-section">
                {n.section}
              </div>
            ) : (
              <NavLink key={n.to} to={n.to} end={n.end} className="side-link">
                <Icon name={n.icon} />
                {n.label}
                {n.count > 0 && <span className="side-count">{n.count}</span>}
              </NavLink>
            )
          )}
        </nav>
        <div className="side-foot">
          <div className="side-user">
            <Avatar name={user.name} size="sm" />
            <div style={{ minWidth: 0 }}>
              <strong>{user.name}</strong>
              <span>{roleLabel}</span>
            </div>
          </div>
        </div>
      </aside>
      <div className="shell-main">
        <header className="topbar">
          <button type="button" className="icon-btn shell-burger" aria-label="Open navigation" onClick={() => setOpen(true)}>
            <Icon name="menu" />
          </button>
          <Link to="/" className="topbar-mark" aria-label="ClipBook home">
            <Brand mark size={30} />
          </Link>
          <div className="crumb">
            {roleLabel} / <strong>{current?.label || 'Overview'}</strong>
          </div>
          <span className="spacer" />
          <Link to="/barbers" className="btn btn-ghost btn-sm hide-sm">
            <Icon name="eye" />
            <span>View site</span>
          </Link>
          <NotificationBell />
          <UserMenu compact />
        </header>
        <div key={location.pathname} className="shell-content page-enter">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
