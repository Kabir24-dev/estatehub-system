import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getInquiries, updateInquiryStatus } from '../api/inquiry.api';
import type { Inquiry } from '../types/account';
import { useAuth } from '../context/useAuth';
import StatusBadge from '../components/StatusBadge';
import { formatDate } from '../utils/format';
import { getErrorMessage } from '../utils/errors';

export default function Inquiries() {
  const { user } = useAuth();
  const isAgent = user?.role?.type === 'agent';

  const [items, setItems] = useState<Inquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');

  const load = useCallback(async () => {
    try {
      setItems(await getInquiries());
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load inquiries.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    getInquiries()
      .then((items) => {
        if (!cancelled) setItems(items);
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err, 'Could not load inquiries.'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const changeStatus = async (item: Inquiry, status: 'contacted' | 'closed') => {
    setBusyId(item.documentId);
    setError('');
    try {
      await updateInquiryStatus(item.documentId, status);
      await load();
    } catch (err) {
      setError(getErrorMessage(err, 'Could not update the inquiry.'));
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="container">
      <h2>{isAgent ? 'Inquiries on my properties' : 'My inquiries'}</h2>

      {error && <p className="error">{error}</p>}
      {loading && <p className="muted">Loading...</p>}
      {!loading && !error && items.length === 0 && (
        <div className="card empty">
          No inquiries yet.{' '}
          {!isAgent && <Link to="/properties">Browse properties</Link>}
        </div>
      )}

      <div className="list">
        {items.map((item) => (
          <div className="card list-item" key={item.documentId}>
            <div className="list-head">
              <strong>
                {item.property ? (
                  <Link to={`/properties/${item.property.documentId}`}>{item.property.title}</Link>
                ) : (
                  'Property'
                )}
              </strong>
              <StatusBadge status={item.inquiryStatus} />
            </div>

            <p>{item.message}</p>
            <p className="muted">Sent {formatDate(item.createdAt)}</p>

            {isAgent && (
              <>
                <p className="muted">
                  From {item.name} · {item.email}
                  {item.phone ? ` · ${item.phone}` : ''}
                </p>
                <div className="row-actions">
                  {item.inquiryStatus === 'new' && (
                    <button
                      type="button"
                      className="btn btn-outline"
                      disabled={busyId === item.documentId}
                      onClick={() => changeStatus(item, 'contacted')}
                    >
                      Mark contacted
                    </button>
                  )}
                  {item.inquiryStatus !== 'closed' && (
                    <button
                      type="button"
                      className="btn btn-outline"
                      disabled={busyId === item.documentId}
                      onClick={() => changeStatus(item, 'closed')}
                    >
                      Close
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}