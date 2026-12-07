import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { bookAppointment } from '../api/appointment.api';
import type { TimeSlot } from '../types/account';
import { daysFromTodayISO } from '../utils/format';
import { getErrorMessage } from '../utils/errors';

const SLOTS: { value: TimeSlot; label: string }[] = [
  { value: 'morning', label: 'Morning (9 AM to 12 PM)' },
  { value: 'afternoon', label: 'Afternoon (12 PM to 4 PM)' },
  { value: 'evening', label: 'Evening (4 PM to 7 PM)' },
];

export default function AppointmentForm({ propertyId }: { propertyId: string }) {
  const [date, setDate] = useState('');
  const [slot, setSlot] = useState<TimeSlot>('morning');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [booked, setBooked] = useState(false);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setBooked(false);

    if (!date) {
      setError('Please choose a date.');
      return;
    }

    setBusy(true);
    try {
      await bookAppointment({
        property: propertyId,
        appointmentDate: date,
        timeSlot: slot,
        ...(notes.trim() ? { notes: notes.trim() } : {}),
      });
      setBooked(true);
      setNotes('');
    } catch (err) {
      setError(getErrorMessage(err, 'Could not book the appointment.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="card form" onSubmit={handleSubmit}>
      <h3>Book a visit</h3>

      <label>
        Date
        <input
          type="date"
          value={date}
          min={daysFromTodayISO(0)}
          max={daysFromTodayISO(90)}
          onChange={(e) => setDate(e.target.value)}
          required
        />
      </label>

      <label>
        Time slot
        <select value={slot} onChange={(e) => setSlot(e.target.value as TimeSlot)}>
          {SLOTS.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
      </label>

      <label>
        Notes (optional)
        <textarea
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          maxLength={500}
        />
      </label>

      {error && <p className="error">{error}</p>}
      {booked && (
        <p className="success">
          Visit requested. <Link to="/appointments">View my appointments</Link>
        </p>
      )}

      <button type="submit" className="btn" disabled={busy}>
        {busy ? 'Booking...' : 'Book visit'}
      </button>
    </form>
  );
}