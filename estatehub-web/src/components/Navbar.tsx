import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import { getSummary } from '../api/profile.api';
import type { Summary } from '../api/profile.api';
import ProfileMenu from './ProfileMenu';
import Logo from './Logo';

const EMPTY: Summary = { inquiries: 0, appointments: 0 };

const linkClass = ({ isActive }: { isActive: boolean }) => (isActive ? 'nav-link active' : 'nav-link');

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const role = user?.role?.type;

  const [summary, setSummary] = useState<Summary>(EMPTY);
  const [menuOpen, setMenuOpen] = useState(false);

  // Refresh the badge numbers on every page change and once a minute
  useEffect(() => {
    if (!user) {
      return;
    }
    let cancelled = false;
    const load = () =>
      getSummary()
        .then((s) => {
          if (!cancelled) setSummary(s);
        })
        .catch(() => {
          /* the badges are optional */
        });

    load();
    const timer = setInterval(load, 60000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [user, location.pathname]);

  const handleLogout = () => {
    logout();
    setSummary(EMPTY);
    setMenuOpen(false);
    navigate('/login');
  };

  const badge = (count: number) => (count > 0 ? <span className="count-badge">{count}</span> : null);

  return (
    <header className="navbar">
      <div className="nav-inner">
        <Link to="/properties" className="brand" aria-label="EstateHub home">
          <Logo height={38} />
        </Link>

        <button
          type="button"
          className="nav-toggle"
          aria-label="Toggle menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((o) => !o)}
        >
          ☰
        </button>

        <nav className={menuOpen ? 'nav-links open' : 'nav-links'}>
          <NavLink to="/properties" className={linkClass} end onClick={() => setMenuOpen(false)}>
            Properties
          </NavLink>

          {role === 'customer' && (
            <NavLink to="/wishlist" className={linkClass}>
              Wishlist
            </NavLink>
          )}

          {role === 'agent' && (
            <NavLink to="/my-properties" className={linkClass}>
              My properties
            </NavLink>
          )}

          {role === 'admin' && (
            <>
              <NavLink to="/admin" className={linkClass} end>
                Dashboard
              </NavLink>
              <NavLink to="/admin/users" className={linkClass}>
                Users
              </NavLink>
              <NavLink to="/admin/agents" className={linkClass}>
                Agents
              </NavLink>
              <NavLink to="/admin/applications" className={linkClass}>
                Applications
              </NavLink>
            </>
          )}

          {(role === 'customer' || role === 'agent') && (
            <>
              <NavLink to="/inquiries" className={linkClass}>
                Inquiries {badge(summary.inquiries)}
              </NavLink>
              <NavLink to="/appointments" className={linkClass}>
                Appointments {badge(summary.appointments)}
              </NavLink>
            </>
          )}
        </nav>

        <div className="nav-right">
          {user ? (
            <ProfileMenu summary={summary} onLogout={handleLogout} />
          ) : (
            <>
              <Link to="/login" className="nav-link">
                Login
              </Link>
              <Link to="/register" className="btn btn-light">
                Register
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}