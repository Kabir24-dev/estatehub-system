import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import PropertyForm from '../components/PropertyForm';
import { getCategories, getLocations } from '../api/lookup.api';
import { getProperty } from '../api/property.api';
import { createProperty, updateProperty } from '../api/myProperty.api';
import type { Category, Location, Property, PropertyPayload } from '../types/property';
import { useAuth } from '../context/useAuth';

export default function PropertyEdit() {
  const { id } = useParams<{ id: string }>(); // undefined when adding
  const { user } = useAuth();
  const navigate = useNavigate();

  const [categories, setCategories] = useState<Category[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [property, setProperty] = useState<Property | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [cats, locs] = await Promise.all([getCategories(), getLocations()]);
        if (cancelled) return;
        setCategories(cats);
        setLocations(locs);

        if (id) {
          const p = await getProperty(id);
          if (cancelled) return;
          if (p.agent?.documentId !== user?.agent?.documentId) {
            setError('You can only edit your own properties.');
          } else {
            setProperty(p);
          }
        }
      } catch {
        if (!cancelled) setError('Could not load the property.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id, user?.agent?.documentId]);

  const handleSubmit = async (data: PropertyPayload) => {
    if (id) await updateProperty(id, data);
    else await createProperty(data);
    navigate('/my-properties');
  };

  if (loading) return <div className="container">Loading...</div>;

  if (!user?.agent) {
    return (
      <div className="container">
        <p className="error">
          Your account is not linked to an agent profile. Ask an admin to link it before adding properties.
        </p>
        <Link to="/properties">Back to properties</Link>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container">
        <p className="error">{error}</p>
        <Link to="/my-properties">← Back to my properties</Link>
      </div>
    );
  }

  return (
    <div className="container">
      <Link to="/my-properties">← Back to my properties</Link>
      <h2>{id ? 'Edit property' : 'Add property'}</h2>
      <PropertyForm
        initial={property}
        categories={categories}
        locations={locations}
        onSubmit={handleSubmit}
      />
    </div>
  );
}