import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import { applyAsAgent, getMyApplications } from '../api/agentApplication.api';
import type { AgentApplication } from '../api/agentApplication.api';
import StatusBadge from '../components/StatusBadge';
import { formatDate } from '../utils/format';
import { getErrorMessage } from '../utils/errors';

const PHONE_PATTERN = /^[0-9+\-\s]{10,15}$/;
const LICENSE_PATTERN = /^[A-Za-z0-9\-/]{5,30}$/;

export default function BecomeAgent() {
  const { user, refresh } = useAuth();
  const role = user?.role?.type;

  const [latest, setLatest] = useState<AgentApplication | null>(null);
  const [loading, setLoading] = useState(true);

  const [fullName, setFullName] = useState(user?.username ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [years, setYears] = useState('0');
  const [bio, setBio] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const list = await getMyApplications();
      setLatest(list[0] ?? null);
    } catch {
      /* the form still works without the status */
    } finally {
      setLoading(false);
    }
  }, []);

  // Load the status, and re-read the user in case the admin approved the request
  useEffect(() => {
    let cancelled = false;
    getMyApplications()
      .then((list) => {
        if (!cancelled) setLatest(list[0] ?? null);
      })
      .catch(() => {
        /* the form still works without the status */
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    refresh().catch(() => {
      /* ignore */
    });
    return () => {
      cancelled = true;
    };
  }, [refresh]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    const n = Number(years);
    if (fullName.trim().length < 3) return setError('Full name must be at least 3 characters.');
    const digits = phone.trim().replace(/\D/g, '');
    if (!PHONE_PATTERN.test(phone.trim()) || digits.length < 10 || digits.length > 15) {
      return setError('Enter a valid phone number (10 to 15 digits).');
    }
    if (!LICENSE_PATTERN.test(licenseNumber.trim())) {
      return setError('Licence number must be 5 to 30 letters, digits, - or /.');
    }
    if (!Number.isInteger(n) || n < 0 || n > 60) {
      return setError('Experience must be a whole number from 0 to 60.');
    }

    setBusy(true);
    try {
      await applyAsAgent({
        fullName: fullName.trim(),
        phone: phone.trim(),
        licenseNumber: licenseNumber.trim(),
        experienceYears: n,
        ...(bio.trim() ? { bio: bio.trim() } : {}),
      });
      await load();
    } catch (err) {
      setError(getErrorMessage(err, 'Could not send your application.'));
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <div className="container narrow">Loading...</div>;

  // Already an agent
  if (role === 'agent') {
    return (
      <div className="container narrow">
        <div className="card notice notice-ok">
          <h2>You are an agent</h2>
          <p>Your application was approved. You can now list properties.</p>
          <Link to="/my-properties" className="btn">
            Go to my properties
          </Link>
        </div>
      </div>
    );
  }

  const pending = latest?.applicationStatus === 'pending';

  return (
    <div className="container narrow">
      <h1 className="page-title">Become an agent</h1>
      <p className="muted">
        Agents can list properties and manage inquiries and visits. An admin reviews every application.
      </p>

      {latest && (
        <div className="card notice">
          <div className="list-head">
            <strong>Your last application</strong>
            <StatusBadge status={latest.applicationStatus} />
          </div>
          <p className="muted">Sent {formatDate(latest.createdAt)}</p>
          {pending && <p>We are reviewing it. Refresh this page later to see the result.</p>}
          {latest.applicationStatus === 'rejected' && (
            <p>
              Your application was not approved.
              {latest.adminNote ? ` Reason: ${latest.adminNote}` : ''} You can apply again below.
            </p>
          )}
        </div>
      )}

      {!pending && (
        <form className="card form-card" onSubmit={handleSubmit}>
          <h2>Application</h2>

          <label>
            Full name
            <input value={fullName} onChange={(e) => setFullName(e.target.value)} required />
          </label>

          <label>
            Phone
            <input value={phone} onChange={(e) => setPhone(e.target.value)} required />
          </label>

          <label>
            Licence number
            <input
              value={licenseNumber}
              onChange={(e) => setLicenseNumber(e.target.value)}
              placeholder="e.g. RERA-12345"
              required
            />
          </label>

          <label>
            Years of experience
            <input type="number" min="0" max="60" value={years} onChange={(e) => setYears(e.target.value)} />
          </label>

          <label>
            About you (optional)
            <textarea rows={4} value={bio} onChange={(e) => setBio(e.target.value)} maxLength={1000} />
          </label>

          {error && <p className="error">{error}</p>}

          <div>
            <button type="submit" className="btn" disabled={busy}>
              {busy ? 'Sending...' : 'Send application'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}