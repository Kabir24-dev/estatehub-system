import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { sendInquiry } from '../api/inquiry.api';
import { getErrorMessage } from '../utils/errors';

const PHONE_PATTERN = /^[0-9+\-\s]{10,15}$/;

export default function InquiryForm({ propertyId }: { propertyId: string }) {
  const [message, setMessage] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSent(false);

    const text = message.trim();
    if (text.length < 10 || text.length > 1000) {
      setError('Message must be 10 to 1000 characters.');
      return;
    }
    const digits = phone.trim().replace(/\D/g, '');
    if (phone.trim() && (!PHONE_PATTERN.test(phone.trim()) || digits.length < 10 || digits.length > 15)) {
      setError('Enter a valid phone number (10 to 15 digits).');
      return;
    }

    setBusy(true);
    try {
      await sendInquiry({
        property: propertyId,
        message: text,
        ...(phone.trim() ? { phone: phone.trim() } : {}),
      });
      setSent(true);
      setMessage('');
    } catch (err) {
      setError(getErrorMessage(err, 'Could not send your inquiry.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="card form" onSubmit={handleSubmit}>
      <h3>Send an inquiry</h3>

      <label>
        Message
        <textarea
          rows={4}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Is this property still available?"
          maxLength={1000}
          required
        />
      </label>

      <label>
        Phone (optional)
        <input value={phone} onChange={(e) => setPhone(e.target.value)} />
      </label>

      {error && <p className="error">{error}</p>}
      {sent && (
        <p className="success">
          Inquiry sent. <Link to="/inquiries">View my inquiries</Link>
        </p>
      )}

      <button type="submit" className="btn" disabled={busy}>
        {busy ? 'Sending...' : 'Send inquiry'}
      </button>
    </form>
  );
}