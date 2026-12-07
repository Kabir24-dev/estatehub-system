import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getAppointments, updateAppointmentStatus } from '../api/appointment.api';
import type { Appointment, AppointmentStatus } from '../types/account';
import { useAuth } from '../context/useAuth';
import StatusBadge from '../components/StatusBadge';
import { formatDate } from '../utils/format';
import { getErrorMessage } from '../utils/errors';

const SLOT_LABEL: Record<string, string> = {
  morning: 'Morning (9 AM to 12 PM)',
  afternoon: 'Afternoon (12 PM to 4 PM)',
  evening: 'Evening (4 PM to 7 PM)',
};

// Which actions each role may take from each status
const NEXT: Record<'agent' | 'customer', Record<AppointmentStatus, AppointmentStatus[]>> = {
  agent: {
    pending: ['confirmed', 'cancelled'],
    confirmed: ['completed', 'cancelled'],
    cancelled: [],
    completed: [],
  },
  customer: {
    pending: ['cancelled'],
    confirmed: ['cancelled'],
    cancelled: [],
    completed: [],
  },
};

const ACTION_LABEL: Record<string, string> = {
  confirmed: 'Confirm',
  completed: 'Mark completed',
  cancelled: 'Cancel',
};

export default function Appointments() {
  const { user } = useAuth();
  const role: 'agent' | 'customer' = user?.role?.type === 'agent' ? 'agent' : 'customer';

  const [items, setItems] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');

  const load = useCallback(async () => {
    try {
      setItems(await getAppointments());
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load appointments.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    getAppointments()
      .then((items) => {
        if (!cancelled) setItems(items);
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err, 'Could not load appointments.'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const changeStatus = async (item: Appointment, status: AppointmentStatus) => {
    if (status === 'cancelled' && !window.confirm('Cancel this appointment?')) return;
    setBusyId(item.documentId);
    setError('');
    try {
      await updateAppointmentStatus(item.documentId, status);
      await load();
    } catch (err) {
      setError(getErrorMessage(err, 'Could not update the appointment.'));
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="container">
      <h2>{role === 'agent' ? 'Appointments on my properties' : 'My appointments'}</h2>

      {error && <p className="error">{error}</p>}
      {loading && <p className="muted">Loading...</p>}
      {!loading && !error && items.length === 0 && (
        <div className="card empty">
          No appointments yet. {role === 'customer' && <Link to="/properties">Browse properties</Link>}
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
              <StatusBadge status={item.appointmentStatus} />
            </div>

            <p>
              {formatDate(item.appointmentDate)} · {SLOT_LABEL[item.timeSlot] ?? item.timeSlot}
            </p>
            {item.notes && <p className="muted">Notes: {item.notes}</p>}
            {role === 'customer' && item.agent && (
              <p className="muted">Agent: {item.agent.fullName}</p>
            )}

            <div className="row-actions">
              {NEXT[role][item.appointmentStatus].map((status) => (
                <button
                  key={status}
                  type="button"
                  className="btn btn-outline"
                  disabled={busyId === item.documentId}
                  onClick={() => changeStatus(item, status)}
                >
                  {ACTION_LABEL[status]}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}