import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { homeFor, useAuth } from '../context/AuthContext';
import { Icon } from '../components/ui';
import NotificationBell from '../components/NotificationBell';
import UserMenu from '../components/UserMenu';

// Approved ClipBook logo. `dark` = placed on a dark surface (ivory artwork).
// `mark` = compact CB monogram only.
export function Brand({ dark, mark, size }) {
  if (mark) {
    return (
      <span className="brand brand-compact" style={size ? { '--logo-h': `${size}px` } : undefined}>
        <img src="/brand/monogram.png" alt="ClipBook" width="512" height="512" />
      </span>
    );
  }
  return (
    <span className="brand" style={size ? { '--logo-h': `${size}px` } : undefined}>
      <img
        src={dark ? '/brand/logo-ivory.png' : '/brand/logo-espresso.png'}
        alt="ClipBook"
        width={dark ? 576 : 601}
        height="144"
        decoding="async"
      />
    </span>
  );
}

function Navbar() {
  const { user } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  const links = [
    { to: '/barbers', label: 'Find a barber' },
    ...(user?.role === 'customer' ? [{ to: '/appointments', label: 'My appointments' }] : []),
    ...(user && user.role !== 'customer' ? [{ to: homeFor(user), label: 'Dashboard' }] : []),
    ...(!user ? [{ to: '/register?role=barber', label: 'For barbers' }] : []),
  ];

  return (
    <>
      <header className={`nav ${scrolled ? 'scrolled' : ''}`}>
        <div className="container nav-inner">
          <Link to="/" aria-label="ClipBook home">
            <Brand />
          </Link>
          <nav className="nav-links" aria-label="Main">
            {links.map((l) => (
              <NavLink key={l.to} to={l.to} className="nav-link">
                {l.label}
              </NavLink>
            ))}
          </nav>
          <div className="nav-actions">
            {user ? (
              <>
                <NotificationBell />
                <UserMenu />
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn-ghost hide-sm">
                  Sign in
                </Link>
                <Link to="/register" className="btn hide-sm">
                  Get started
                </Link>
              </>
            )}
            <button
              type="button"
              className="icon-btn nav-burger"
              aria-label={open ? 'Close menu' : 'Open menu'}
              aria-expanded={open}
              onClick={() => setOpen((o) => !o)}
            >
              <Icon name={open ? 'x' : 'menu'} />
            </button>
          </div>
        </div>
      </header>
      {open && (
        <div className="mobile-sheet">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} className="nav-link">
              {l.label}
            </NavLink>
          ))}
          {!user && (
            <div className="stack" style={{ marginTop: 24 }}>
              <Link to="/register" className="btn btn-lg btn-block">
                Create an account
              </Link>
              <Link to="/login" className="btn btn-secondary btn-lg btn-block">
                Sign in
              </Link>
            </div>
          )}
        </div>
      )}
    </>
  );
}

function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <Brand dark size={36} />
            <p style={{ marginTop: 14, maxWidth: 320, fontSize: 14 }}>
              Book a chair with the barbers you trust. Real availability, instant confirmations, no phone tag.
            </p>
          </div>
          <div>
            <h4>Customers</h4>
            <Link to="/barbers">Find a barber</Link>
            <Link to="/appointments">My appointments</Link>
            <Link to="/register">Create account</Link>
          </div>
          <div>
            <h4>Barbers</h4>
            <Link to="/register?role=barber">List your shop</Link>
            <Link to="/login">Barber sign in</Link>
          </div>
        </div>
        <div className="footer-bottom">© {new Date().getFullYear()} ClipBook. All rights reserved.</div>
      </div>
    </footer>
  );
}

export default function PublicLayout() {
  const location = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);
  return (
    <>
      <Navbar />
      <main key={location.pathname} className="page-enter">
        <Outlet />
      </main>
      <Footer />
    </>
  );
}

