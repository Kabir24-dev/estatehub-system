import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { listUsers, setUserRole } from '../../api/admin.api';
import type { AdminUser } from '../../types/admin';
import type { Pagination as PageInfo } from '../../types/property';
import Pagination from '../../components/Pagination';
import { formatDate } from '../../utils/format';
import { getErrorMessage } from '../../utils/errors';

const PHONE_PATTERN = /^[0-9+\-\s]{10,15}$/;

export default function AdminUsers() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [pageInfo, setPageInfo] = useState<PageInfo | null>(null);
  const [page, setPage] = useState(1);
  const [qInput, setQInput] = useState('');
  const [q, setQ] = useState('');
  const [role, setRole] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busyId, setBusyId] = useState('');

  // The "make agent" dialog, for users without an agent profile yet
  const [promote, setPromote] = useState<AdminUser | null>(null);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [promoteError, setPromoteError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await listUsers({ page, q, role });
      setUsers(result.items);
      setPageInfo(result.pagination);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load users.'));
    } finally {
      setLoading(false);
    }
  }, [page, q, role]);

  useEffect(() => {
    let cancelled = false;
    listUsers({ page, q, role })
      .then((result) => {
        if (!cancelled) {
          setUsers(result.items);
          setPageInfo(result.pagination);
        }
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err, 'Could not load users.'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [page, q, role]);

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    setPage(1);
    setQ(qInput.trim());
  };

  const apply = async (u: AdminUser, next: 'customer' | 'agent', extra?: { fullName: string; phone: string }) => {
    setBusyId(u.documentId);
    setError('');
    setNotice('');
    try {
      await setUserRole(u.documentId, next, extra);
      setNotice(`${u.username} is now ${next === 'agent' ? 'an agent' : 'a customer'}.`);
      await load();
    } finally {
      setBusyId('');
    }
  };

  const changeRole = async (u: AdminUser, next: 'customer' | 'agent') => {
    if (next === 'agent' && !u.agent) {
      setFullName(u.username);
      setPhone(u.phone ?? '');
      setPromoteError('');
      setPromote(u);
      return;
    }
    if (!window.confirm(`Change ${u.username} to ${next}?`)) return;
    try {
      await apply(u, next);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not change the role.'));
    }
  };

  const submitPromote = async (e: FormEvent) => {
    e.preventDefault();
    if (!promote) return;
    setPromoteError('');

    if (fullName.trim().length < 3) return setPromoteError('Full name must be at least 3 characters.');
    const digits = phone.trim().replace(/\D/g, '');
    if (!PHONE_PATTERN.test(phone.trim()) || digits.length < 10 || digits.length > 15) {
      return setPromoteError('Enter a valid phone number (10 to 15 digits).');
    }

    try {
      await apply(promote, 'agent', { fullName: fullName.trim(), phone: phone.trim() });
      setPromote(null);
    } catch (err) {
      setPromoteError(getErrorMessage(err, 'Could not change the role.'));
    }
  };

  return (
    <div className="container">
      <h1 className="page-title">Users</h1>

      <form className="toolbar" onSubmit={handleSearch}>
        <input
          placeholder="Search username or email..."
          value={qInput}
          onChange={(e) => setQInput(e.target.value)}
          maxLength={100}
        />
        <select
          value={role}
          onChange={(e) => {
            setPage(1);
            setRole(e.target.value);
          }}
        >
          <option value="">All roles</option>
          <option value="customer">Customers</option>
          <option value="agent">Agents</option>
          <option value="admin">Admins</option>
        </select>
        <button type="submit" className="btn">
          Search
        </button>
      </form>

      {error && <p className="error">{error}</p>}
      {notice && <p className="success">{notice}</p>}
      {loading && <p className="muted">Loading...</p>}

      <div className="card table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>User</th>
              <th>Phone</th>
              <th>Role</th>
              <th>Properties</th>
              <th>Joined</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.documentId}>
                <td>
                  <strong>{u.agent?.fullName ?? u.username}</strong>
                  <br />
                  <span className="muted">{u.email}</span>
                </td>
                <td>{u.phone || '—'}</td>
                <td>
                  {u.role?.type === 'admin' ? (
                    <span className="role-pill role-admin">Admin</span>
                  ) : (
                    <select
                      className="row-select"
                      value={u.role?.type ?? 'customer'}
                      disabled={busyId === u.documentId}
                      onChange={(e) => changeRole(u, e.target.value as 'customer' | 'agent')}
                    >
                      <option value="customer">Customer</option>
                      <option value="agent">Agent</option>
                    </select>
                  )}
                </td>
                <td>{u.agent ? u.propertyCount : '—'}</td>
                <td>{formatDate(u.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!loading && users.length === 0 && <p className="empty">No users match your search.</p>}
      </div>

      {pageInfo && <Pagination page={page} pageCount={pageInfo.pageCount} onChange={setPage} />}

      {promote && (
        <div className="modal-backdrop" onClick={() => setPromote(null)}>
          <form className="card modal form" onClick={(e) => e.stopPropagation()} onSubmit={submitPromote}>
            <h2>Make {promote.username} an agent</h2>
            <p className="muted">An agent profile is created and linked to this account.</p>

            <label>
              Full name
              <input value={fullName} onChange={(e) => setFullName(e.target.value)} required />
            </label>
            <label>
              Phone
              <input value={phone} onChange={(e) => setPhone(e.target.value)} required />
            </label>

            {promoteError && <p className="error">{promoteError}</p>}

            <div className="row-actions">
              <button type="submit" className="btn" disabled={busyId === promote.documentId}>
                Make agent
              </button>
              <button type="button" className="btn btn-outline" onClick={() => setPromote(null)}>
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}