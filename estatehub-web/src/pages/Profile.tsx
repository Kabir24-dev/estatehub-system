import { useRef, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import { removeAvatar, updateProfile, uploadAvatar } from '../api/profile.api';
import Avatar from '../components/Avatar';
import { getErrorMessage } from '../utils/errors';

const ALLOWED = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_SIZE = 2 * 1024 * 1024; // 2 MB, same as the server
const PHONE_PATTERN = /^[0-9+\-\s]{10,15}$/;

export default function Profile() {
  const { user, refresh } = useAuth();
  const fileInput = useRef<HTMLInputElement>(null);

  const [username, setUsername] = useState(user?.username ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [saved, setSaved] = useState(false);

  if (!user) return null;

  const role = user.role?.type;
  const displayName = user.agent?.fullName ?? user.username;

  const handleFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setPhotoError('');
    if (!ALLOWED.includes(file.type)) {
      setPhotoError('Use a JPG, PNG or WEBP image.');
      return;
    }
    if (file.size > MAX_SIZE) {
      setPhotoError('The image must be 2 MB or smaller.');
      return;
    }

    setPhotoBusy(true);
    try {
      await uploadAvatar(file);
      await refresh();
    } catch (err) {
      setPhotoError(getErrorMessage(err, 'Could not upload the photo.'));
    } finally {
      setPhotoBusy(false);
    }
  };

  const handleRemove = async () => {
    setPhotoError('');
    setPhotoBusy(true);
    try {
      await removeAvatar();
      await refresh();
    } catch (err) {
      setPhotoError(getErrorMessage(err, 'Could not remove the photo.'));
    } finally {
      setPhotoBusy(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSaved(false);

    const changes: { username?: string; phone?: string } = {};
    if (username.trim() !== user.username) {
      if (username.trim().length < 3) {
        setFormError('Username must be at least 3 characters.');
        return;
      }
      changes.username = username.trim();
    }
    if (phone.trim() !== (user.phone ?? '')) {
      const digits = phone.trim().replace(/\D/g, '');
      if (phone.trim() !== '' && (!PHONE_PATTERN.test(phone.trim()) || digits.length < 10 || digits.length > 15)) {
        setFormError('Enter a valid phone number (10 to 15 digits).');
        return;
      }
      changes.phone = phone.trim();
    }
    if (Object.keys(changes).length === 0) {
      setFormError('Nothing to update.');
      return;
    }

    setSaving(true);
    try {
      await updateProfile(changes);
      await refresh();
      setSaved(true);
    } catch (err) {
      setFormError(getErrorMessage(err, 'Could not save your changes.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="container narrow">
      <h1 className="page-title">My profile</h1>

      <div className="card profile-card">
        <div className="profile-photo">
          <Avatar name={displayName} url={user.avatarUrl} size={120} />
          <div className="photo-actions">
            <input
              ref={fileInput}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFile}
              hidden
            />
            <button
              type="button"
              className="btn"
              disabled={photoBusy}
              onClick={() => fileInput.current?.click()}
            >
              {photoBusy ? 'Working...' : user.avatarUrl ? 'Change photo' : 'Upload photo'}
            </button>
            {user.avatarUrl && (
              <button type="button" className="btn btn-outline" disabled={photoBusy} onClick={handleRemove}>
                Remove
              </button>
            )}
            <small className="muted">JPG, PNG or WEBP, up to 2 MB.</small>
            {photoError && <p className="error">{photoError}</p>}
          </div>
        </div>

        <div className="profile-summary">
          <h2>{displayName}</h2>
          <p className="muted">{user.email}</p>
          <span className={`role-pill role-${role ?? 'user'}`}>{user.role?.name ?? 'User'}</span>
          {role === 'agent' && (
            <p className="muted">
              Agent profile: <strong>{user.agent?.fullName ?? 'not linked'}</strong> ·{' '}
              <Link to="/my-properties">My properties</Link>
            </p>
          )}
        </div>
      </div>

      <form className="card form-card" onSubmit={handleSubmit}>
        <h2>Account details</h2>

        <label>
          Username
          <input value={username} onChange={(e) => setUsername(e.target.value)} required />
        </label>

        <label>
          Email
          <input value={user.email} disabled />
        </label>

        <label>
          Phone
          <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="9876543210" />
        </label>

        {formError && <p className="error">{formError}</p>}
        {saved && <p className="success">Your changes were saved.</p>}

        <div>
          <button type="submit" className="btn" disabled={saving}>
            {saving ? 'Saving...' : 'Save changes'}
          </button>
        </div>
      </form>
    </div>
  );
}