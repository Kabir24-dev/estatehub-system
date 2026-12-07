import { useEffect, useMemo, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import type {
  Category,
  Location,
  Property,
  PropertyPayload,
  StrapiImage,
} from '../types/property';
import { uploadImages } from '../api/upload.api';
import { mediaUrl } from '../utils/media';
import { getErrorMessage } from '../utils/errors';

const ALLOWED = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_SIZE = 10 * 1024 * 1024; // 10 MB, same as the server limit
const MAX_IMAGES = 10;

interface Props {
  initial?: Property | null;
  categories: Category[];
  locations: Location[];
  onSubmit: (data: PropertyPayload) => Promise<void>;
  submitLabel?: string;
}

// '' -> null, a whole number >= 0 -> the number, anything else -> 'invalid'
const optionalInt = (value: string): number | null | 'invalid' => {
  if (value.trim() === '') return null;
  const n = Number(value);
  return Number.isInteger(n) && n >= 0 ? n : 'invalid';
};

export default function PropertyForm({
  initial,
  categories,
  locations,
  onSubmit,
  submitLabel,
}: Props) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [price, setPrice] = useState(initial ? String(initial.price) : '');
  const [listingType, setListingType] = useState<'sale' | 'rent'>(initial?.listingType ?? 'sale');
  const [areaSqft, setAreaSqft] = useState(initial ? String(initial.areaSqft) : '');
  const [bedrooms, setBedrooms] = useState(initial?.bedrooms != null ? String(initial.bedrooms) : '');
  const [bathrooms, setBathrooms] = useState(initial?.bathrooms != null ? String(initial.bathrooms) : '');
  const [category, setCategory] = useState(initial?.category?.documentId ?? '');
  const [location, setLocation] = useState(initial?.location?.documentId ?? '');

  const [existing, setExisting] = useState<StrapiImage[]>(initial?.images ?? []);
  const [files, setFiles] = useState<File[]>([]);

  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  // Previews of newly chosen files, cleaned up when they change
  const previews = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
  useEffect(() => () => previews.forEach((u) => URL.revokeObjectURL(u)), [previews]);

  const handleFiles = (e: ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files ?? []);
    e.target.value = ''; // lets the same file be chosen again later
    if (picked.length === 0) return;

    for (const f of picked) {
      if (!ALLOWED.includes(f.type)) {
        setError(`"${f.name}" is not allowed. Use JPG, PNG or WEBP images.`);
        return;
      }
      if (f.size > MAX_SIZE) {
        setError(`"${f.name}" is larger than 10 MB.`);
        return;
      }
    }
    if (existing.length + files.length + picked.length > MAX_IMAGES) {
      setError(`A property can have at most ${MAX_IMAGES} images.`);
      return;
    }
    setError('');
    setFiles((prev) => [...prev, ...picked]);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    const priceNum = Number(price);
    const areaNum = Number(areaSqft);
    const beds = optionalInt(bedrooms);
    const baths = optionalInt(bathrooms);

    if (title.trim().length < 3) return setError('Title must be at least 3 characters.');
    if (!description.trim()) return setError('Description is required.');
    if (!(priceNum > 0)) return setError('Price must be greater than 0.');
    if (!(areaNum > 0)) return setError('Area must be greater than 0.');
    if (beds === 'invalid') return setError('Bedrooms must be a whole number.');
    if (baths === 'invalid') return setError('Bathrooms must be a whole number.');
    if (!category) return setError('Please choose a category.');
    if (!location) return setError('Please choose a location.');

    setSaving(true);
    try {
      // 1) upload new files, 2) send the ids with the property
      let newIds: number[] = [];
      if (files.length > 0) {
        const uploaded = await uploadImages(files);
        newIds = uploaded.map((u) => u.id);
      }

      const payload: PropertyPayload = {
        title: title.trim(),
        description: description.trim(),
        price: priceNum,
        listingType,
        areaSqft: areaNum,
        bedrooms: beds,
        bathrooms: baths,
        category,
        location,
      };

      // On edit the list replaces the old one, so kept images must be included
      if (initial || newIds.length > 0) {
        payload.images = [...existing.map((i) => i.id), ...newIds];
      }

      await onSubmit(payload);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not save the property.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="card prop-form" onSubmit={handleSubmit}>
      <label className="span-2">
        Title
        <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={150} required />
      </label>

      <label className="span-2">
        Description
        <textarea rows={4} value={description} onChange={(e) => setDescription(e.target.value)} required />
      </label>

      <label>
        Listing type
        <select value={listingType} onChange={(e) => setListingType(e.target.value as 'sale' | 'rent')}>
          <option value="sale">For sale</option>
          <option value="rent">For rent</option>
        </select>
      </label>

      <label>
        Price (₹){listingType === 'rent' ? ' per month' : ''}
        <input type="number" min="1" value={price} onChange={(e) => setPrice(e.target.value)} required />
      </label>

      <label>
        Category
        <select value={category} onChange={(e) => setCategory(e.target.value)} required>
          <option value="">Choose a category</option>
          {categories.map((c) => (
            <option key={c.documentId} value={c.documentId}>
              {c.name}
            </option>
          ))}
        </select>
      </label>

      <label>
        Location
        <select value={location} onChange={(e) => setLocation(e.target.value)} required>
          <option value="">Choose a location</option>
          {locations.map((l) => (
            <option key={l.documentId} value={l.documentId}>
              {l.area}
              {l.city ? `, ${l.city.name}` : ''}
            </option>
          ))}
        </select>
      </label>

      <label>
        Area (sqft)
        <input type="number" min="1" value={areaSqft} onChange={(e) => setAreaSqft(e.target.value)} required />
      </label>

      <label>
        Bedrooms
        <input type="number" min="0" value={bedrooms} onChange={(e) => setBedrooms(e.target.value)} />
      </label>

      <label>
        Bathrooms
        <input type="number" min="0" value={bathrooms} onChange={(e) => setBathrooms(e.target.value)} />
      </label>

      <div className="span-2 img-section">
        <span>
          Images ({existing.length + files.length}/{MAX_IMAGES})
        </span>

        <div className="img-grid">
          {existing.map((img) => (
            <div className="img-tile" key={img.id}>
              <img src={mediaUrl(img.formats?.thumbnail?.url ?? img.url)!} alt="" />
              <button
                type="button"
                className="img-remove"
                aria-label="Remove image"
                onClick={() => setExisting((list) => list.filter((i) => i.id !== img.id))}
              >
                ×
              </button>
            </div>
          ))}

          {files.map((f, i) => (
            <div className="img-tile new" key={`${f.name}-${i}`}>
              <img src={previews[i]} alt="" />
              <button
                type="button"
                className="img-remove"
                aria-label="Remove image"
                onClick={() => setFiles((list) => list.filter((_, idx) => idx !== i))}
              >
                ×
              </button>
            </div>
          ))}
        </div>

        <input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={handleFiles} />
        <small className="muted">JPG, PNG or WEBP, up to 10 MB each. New images upload when you save.</small>
      </div>

      {error && <p className="error span-2">{error}</p>}

      <div className="span-2">
        <button type="submit" className="btn" disabled={saving}>
          {saving ? 'Saving...' : submitLabel ?? (initial ? 'Update property' : 'Create property')}
        </button>
      </div>
    </form>
  );
}