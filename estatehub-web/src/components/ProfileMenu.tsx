import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import type { Summary } from '../api/profile.api';
import Avatar from './Avatar';

interface Props {
  summary: Summary;
  onLogout: () => void;
}

export default function ProfileMenu({ summary, onLogout }: Props) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (!user) return null;

  const role = user.role?.type;
  const name = user.agent?.fullName ?? user.username;
  const total = summary.inquiries + summary.appointments;

  return (
    <div className="profile-menu" ref={ref}>
      <button
        type="button"
        className="profile-trigger"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <Avatar name={name} url={user.avatarUrl} size={36} />
        <span className="profile-name">{name}</span>
        <span className="caret" aria-hidden="true">▾</span>
        {total > 0 && <span className="dot-badge" aria-label={`${total} new`} />}
      </button>

      {open && (
        <div className="profile-dropdown" role="menu">
          <div className="pd-head">
            <Avatar name={name} url={user.avatarUrl} size={56} />
            <div className="pd-who">
              <strong>{name}</strong>
              <span className="pd-email">{user.email}</span>
              <span className={`role-pill role-${role ?? 'user'}`}>{user.role?.name ?? 'User'}</span>
            </div>
          </div>

          <dl className="pd-details">
            <div>
              <dt>Username</dt>
              <dd>{user.username}</dd>
            </div>
            <div>
              <dt>Phone</dt>
              <dd>{user.phone || 'Not added'}</dd>
            </div>
          </dl>

          <div className="pd-links">
            <Link to="/profile" role="menuitem" onClick={() => setOpen(false)}>My profile</Link>
            {role === 'admin' && <Link to="/admin" role="menuitem">Admin dashboard</Link>}
            {role === 'customer' && <Link to="/wishlist" role="menuitem">Wishlist</Link>}
            {role === 'customer' && <Link to="/become-agent" role="menuitem">Become an agent</Link>}
            {role === 'agent' && <Link to="/my-properties" role="menuitem">My properties</Link>}
            {(role === 'customer' || role === 'agent') && (
              <>
                <Link to="/inquiries" role="menuitem">
                  Inquiries
                  {summary.inquiries > 0 && <span className="count-badge">{summary.inquiries}</span>}
                </Link>
                <Link to="/appointments" role="menuitem">
                  Appointments
                  {summary.appointments > 0 && <span className="count-badge">{summary.appointments}</span>}
                </Link>
              </>
            )}
          </div>

          <button type="button" className="pd-logout" onClick={onLogout} role="menuitem">
            Log out
          </button>
        </div>
      )}
    </div>
  );
}