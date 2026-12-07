import { Link } from 'react-router-dom';
import type { Property } from '../types/property';
import { mediaUrl } from '../utils/media';
import { formatPrice } from '../utils/format';

export default function PropertyCard({ property }: { property: Property }) {
  const first = property.images?.[0];
  const img = mediaUrl(first?.formats?.small?.url ?? first?.url);
  const place = [property.location?.area, property.location?.city?.name].filter(Boolean).join(', ');

  return (
    <Link to={`/properties/${property.documentId}`} className="prop-card">
      <div className="prop-img">
        {img ? <img src={img} alt={property.title} loading="lazy" /> : <div className="prop-noimg">🏠</div>}
        <span className={`badge badge-${property.listingType}`}>
          {property.listingType === 'rent' ? 'For rent' : 'For sale'}
        </span>
        {property.featured && <span className="badge badge-featured">Featured</span>}
      </div>

      <div className="prop-body">
        <p className="prop-price">{formatPrice(property.price, property.listingType)}</p>
        <h3 className="prop-title">{property.title}</h3>
        {place && <p className="prop-loc">📍 {place}</p>}

        <ul className="prop-feats">
          {property.bedrooms != null && <li>🛏 {property.bedrooms} bed</li>}
          {property.bathrooms != null && <li>🚿 {property.bathrooms} bath</li>}
          <li>📐 {property.areaSqft} sqft</li>
        </ul>

        {property.category && <span className="prop-cat">{property.category.name}</span>}
      </div>
    </Link>
  );
}