import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { getProperty } from '../api/property.api';
import type { Property } from '../types/property';
import { useAuth } from '../context/useAuth';
import { mediaUrl } from '../utils/media';
import { formatPrice } from '../utils/format';
import WishlistButton from '../components/WishlistButton';
import InquiryForm from '../components/InquiryForm';
import AppointmentForm from '../components/AppointmentForm';

export default function PropertyDetail() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const location = useLocation();
  const role = user?.role?.type;

  const [property, setProperty] = useState<Property | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [selected, setSelected] = useState(0);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;

    getProperty(id)
      .then((p) => {
        if (!cancelled) {
          setProperty(p);
          setNotFound(false);
          setSelected(0);
        }
      })
      .catch(() => {
        if (!cancelled) setNotFound(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  if (loading || property?.documentId !== id) return <div className="container">Loading...</div>;

  if (notFound || !property) {
    return (
      <div className="container">
        <p className="error">Property not found.</p>
        <Link to="/properties">← Back to properties</Link>
      </div>
    );
  }

  const images = property.images ?? [];
  const main = mediaUrl(images[selected]?.url);
  const place = [property.location?.area, property.location?.city?.name].filter(Boolean).join(', ');

  return (
    <div className="container">
      <Link to="/properties">← Back to properties</Link>

      <div className="detail-grid">
        <div>
          <div className="gallery-main">
            {main ? <img src={main} alt={property.title} /> : <div className="prop-noimg big">🏠</div>}
          </div>

          {images.length > 1 && (
            <div className="gallery-thumbs">
              {images.map((img, i) => (
                <button
                  type="button"
                  key={img.id}
                  className={i === selected ? 'thumb active' : 'thumb'}
                  onClick={() => setSelected(i)}
                >
                  <img src={mediaUrl(img.formats?.thumbnail?.url ?? img.url)!} alt="" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="card detail-info">
          <span className={`badge badge-${property.listingType} static`}>
            {property.listingType === 'rent' ? 'For rent' : 'For sale'}
          </span>
          <h2>{property.title}</h2>
          <p className="prop-price big">{formatPrice(property.price, property.listingType)}</p>
          {place && <p className="muted">{place}</p>}
          {property.location?.address && <p className="muted">{property.location.address}</p>}

          <ul className="facts">
            {property.bedrooms != null && <li>{property.bedrooms} bedrooms</li>}
            {property.bathrooms != null && <li>{property.bathrooms} bathrooms</li>}
            <li>{property.areaSqft} sqft</li>
            {property.category && <li>{property.category.name}</li>}
            <li>Status: {property.propertyStatus}</li>
          </ul>

          {property.agent && (
            <div className="agent-box">
              <strong>Listed by {property.agent.fullName}</strong>
              {property.agent.phone && <p className="muted">Phone: {property.agent.phone}</p>}
              {property.agent.experienceYears != null && (
                <p className="muted">{property.agent.experienceYears} years of experience</p>
              )}
            </div>
          )}

          {role === 'customer' && (
            <div className="agent-box">
              <WishlistButton propertyId={property.documentId} />
            </div>
          )}
        </div>
      </div>

      <div className="card section">
        <h3>Description</h3>
        <p>{property.description}</p>
      </div>

      {property.documents && property.documents.length > 0 && (
        <div className="card section">
          <h3>Documents</h3>
          <ul>
            {property.documents.map((d) => (
              <li key={d.id}>
                <a href={mediaUrl(d.url)!} target="_blank" rel="noreferrer">
                  {d.name}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      {role === 'customer' && (
        <div className="action-grid">
          <InquiryForm propertyId={property.documentId} />
          {property.propertyStatus === 'available' ? (
            <AppointmentForm propertyId={property.documentId} />
          ) : (
            <div className="card">
              <h3>Book a visit</h3>
              <p className="muted">This property is not available for visits.</p>
            </div>
          )}
        </div>
      )}

      {!user && (
        <div className="card section">
          <Link to="/login" state={{ from: location }}>
            Log in
          </Link>{' '}
          as a customer to save this property, send an inquiry or book a visit.
        </div>
      )}
    </div>
  );
}