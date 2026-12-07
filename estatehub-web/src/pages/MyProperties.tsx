import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { deleteProperty, getMyProperties } from '../api/myProperty.api';
import type { Pagination as PageInfo, Property } from '../types/property';
import PropertyCard from '../components/PropertyCard';
import Pagination from '../components/Pagination';
import { getErrorMessage } from '../utils/errors';

export default function MyProperties() {
  const [items, setItems] = useState<Property[]>([]);
  const [pageInfo, setPageInfo] = useState<PageInfo | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const result = await getMyProperties(page);
      setItems(result.items);
      setPageInfo(result.pagination);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load your properties.'));
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    let cancelled = false;
    getMyProperties(page)
      .then((result) => {
        if (!cancelled) {
          setItems(result.items);
          setPageInfo(result.pagination);
        }
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err, 'Could not load your properties.'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [page]);

  const handleDelete = async (p: Property) => {
    if (!window.confirm(`Delete "${p.title}"? This cannot be undone.`)) return;
    setError('');
    try {
      await deleteProperty(p.documentId);
      // If that was the last card on this page, go back one page
      if (items.length === 1 && page > 1) {
        setLoading(true);
        setPage(page - 1);
      } else {
        setLoading(true);
        await load();
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Could not delete the property.'));
    }
  };

  return (
    <div className="container">
      <div className="page-head">
        <h2>My properties</h2>
        <Link to="/my-properties/new" className="btn">
          + Add property
        </Link>
      </div>

      {error && <p className="error">{error}</p>}
      {loading && <p className="muted">Loading...</p>}

      {!loading && !error && items.length === 0 && (
        <div className="card empty">
          You have no properties yet. <Link to="/my-properties/new">Add your first one</Link>
        </div>
      )}

      <div className="prop-grid">
        {items.map((p) => (
          <div key={p.documentId}>
            <PropertyCard property={p} />
            <div className="card-actions">
              <Link to={`/my-properties/${p.documentId}/edit`} className="btn btn-outline">
                Edit
              </Link>
              <button type="button" className="btn btn-danger" onClick={() => handleDelete(p)}>
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>

      {pageInfo && (
        <Pagination
          page={page}
          pageCount={pageInfo.pageCount}
          onChange={(nextPage) => {
            setLoading(true);
            setError('');
            setPage(nextPage);
          }}
        />
      )}
    </div>
  );
}