import { useCallback, useEffect, useState } from 'react';
import { decideApplication, listApplications } from '../../api/admin.api';
import type { AdminApplication } from '../../types/admin';
import StatusBadge from '../../components/StatusBadge';
import { formatDate } from '../../utils/format';
import { getErrorMessage } from '../../utils/errors';

const TABS = [
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
  { value: '', label: 'All' },
];

export default function AdminApplications() {
  const [status, setStatus] = useState('pending');
  const [items, setItems] = useState<AdminApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busyId, setBusyId] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setItems(await listApplications(status));
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load applications.'));
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => {
    let cancelled = false;
    listApplications(status)
      .then((items) => {
        if (!cancelled) setItems(items);
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err, 'Could not load applications.'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [status]);

  const decide = async (item: AdminApplication, next: 'approved' | 'rejected') => {
    let note = '';
    if (next === 'rejected') {
      const reason = window.prompt('Reason for rejecting (the applicant will see it):');
      if (!reason || !reason.trim()) return;
      note = reason.trim();
    } else if (!window.confirm(`Approve ${item.fullName}? They become an agent immediately.`)) {
      return;
    }

    setBusyId(item.documentId);
    setError('');
    setNotice('');
    try {
      await decideApplication(item.documentId, next, note);
      setNotice(next === 'approved' ? `${item.fullName} is now an agent.` : 'Application rejected.');
      await load();
    } catch (err) {
      setError(getErrorMessage(err, 'Could not save the decision.'));
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="container">
      <h1 className="page-title">Agent applications</h1>

      <div className="tabs">
        {TABS.map((t) => (
          <button
            key={t.label}
            type="button"
            className={status === t.value ? 'tab active' : 'tab'}
            onClick={() => setStatus(t.value)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {error && <p className="error">{error}</p>}
      {notice && <p className="success">{notice}</p>}
      {loading && <p className="muted">Loading...</p>}
      {!loading && items.length === 0 && <div className="card empty">No applications here.</div>}

      <div className="list">
        {items.map((a) => (
          <div className="card list-item" key={a.documentId}>
            <div className="list-head">
              <strong>{a.fullName}</strong>
              <StatusBadge status={a.applicationStatus} />
            </div>
            <p className="muted">
              {a.applicant ? `${a.applicant.username} · ${a.applicant.email}` : 'Account removed'} · sent{' '}
              {formatDate(a.createdAt)}
            </p>
            <p>
              Phone {a.phone} · Licence <strong>{a.licenseNumber}</strong> · {a.experienceYears} years
            </p>
            {a.bio && <p>{a.bio}</p>}
            {a.adminNote && <p className="muted">Admin note: {a.adminNote}</p>}

            {a.applicationStatus === 'pending' && (
              <div className="row-actions">
                <button
                  type="button"
                  className="btn"
                  disabled={busyId === a.documentId}
                  onClick={() => decide(a, 'approved')}
                >
                  Approve
                </button>
                <button
                  type="button"
                  className="btn btn-danger"
                  disabled={busyId === a.documentId}
                  onClick={() => decide(a, 'rejected')}
                >
                  Reject
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}