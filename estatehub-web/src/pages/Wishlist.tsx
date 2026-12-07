import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getWishlist, removeFromWishlist } from '../api/wishlist.api';
import type { WishlistEntry } from '../types/account';
import PropertyCard from '../components/PropertyCard';
import { getErrorMessage } from '../utils/errors';

export default function Wishlist() {
  const [entries, setEntries] = useState<WishlistEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    getWishlist()
      .then((list) => {
        if (!cancelled) setEntries(list);
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err, 'Could not load your wishlist.'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleRemove = async (entry: WishlistEntry) => {
    setError('');
    try {
      await removeFromWishlist(entry.documentId);
      setEntries((list) => list.filter((e) => e.documentId !== entry.documentId));
    } catch (err) {
      setError(getErrorMessage(err, 'Could not remove the property.'));
    }
  };

  return (
    <div className="container">
      <h2>My wishlist</h2>

      {error && <p className="error">{error}</p>}
      {loading && <p className="muted">Loading...</p>}

      {!loading && !error && entries.length === 0 && (
        <div className="card empty">
          Nothing saved yet. <Link to="/properties">Browse properties</Link>
        </div>
      )}

      <div className="prop-grid">
        {entries.map(
          (entry) =>
            entry.property && (
              <div key={entry.documentId}>
                <PropertyCard property={entry.property} />
                <button
                  type="button"
                  className="btn btn-outline remove-btn"
                  onClick={() => handleRemove(entry)}
                >
                  Remove from wishlist
                </button>
              </div>
            )
        )}
      </div>
    </div>
  );
}