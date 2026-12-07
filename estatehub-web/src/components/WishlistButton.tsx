import { useEffect, useState } from 'react';
import { addToWishlist, getWishlist, removeFromWishlist } from '../api/wishlist.api';
import { getErrorMessage } from '../utils/errors';

export default function WishlistButton({ propertyId }: { propertyId: string }) {
  const [entryId, setEntryId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    getWishlist()
      .then((list) => {
        if (cancelled) return;
        const found = list.find((e) => e.property?.documentId === propertyId);
        setEntryId(found?.documentId ?? null);
      })
      .catch(() => {
        /* the button still works without the initial check */
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [propertyId]);

  const toggle = async () => {
    setBusy(true);
    setError('');
    try {
      if (entryId) {
        await removeFromWishlist(entryId);
        setEntryId(null);
      } else {
        const entry = await addToWishlist(propertyId);
        setEntryId(entry.documentId);
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Could not update your wishlist.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <button
        type="button"
        className={entryId ? 'btn btn-outline' : 'btn'}
        onClick={toggle}
        disabled={loading || busy}
      >
        {entryId ? '♥ Saved (click to remove)' : '♡ Save property'}
      </button>
      {error && <p className="error">{error}</p>}
    </div>
  );
}