import { useState } from 'react';
import type { FormEvent } from 'react';
import type { Category, City } from '../types/property';

const KEYS = ['q', 'listingType', 'category', 'city', 'minPrice', 'maxPrice', 'bedrooms', 'sort'] as const;

interface Props {
  params: URLSearchParams;
  categories: Category[];
  cities: City[];
  onApply: (values: Record<string, string>) => void;
  onClear: () => void;
}

export default function PropertyFilters({ params, categories, cities, onApply, onClear }: Props) {
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(KEYS.map((k) => [k, params.get(k) ?? '']))
  );
  const [error, setError] = useState('');

  const set = (key: string, value: string) => setValues((v) => ({ ...v, [key]: value }));

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const min = values.minPrice === '' ? null : Number(values.minPrice);
    const max = values.maxPrice === '' ? null : Number(values.maxPrice);

    if ((min !== null && (Number.isNaN(min) || min < 0)) || (max !== null && (Number.isNaN(max) || max < 0))) {
      setError('Price must be a positive number.');
      return;
    }
    if (min !== null && max !== null && min > max) {
      setError('Minimum price cannot be greater than maximum price.');
      return;
    }
    setError('');
    onApply(values);
  };

  return (
    <form className="card filters" onSubmit={handleSubmit}>
      <input
        placeholder="Search title, area or city..."
        value={values.q}
        onChange={(e) => set('q', e.target.value)}
        maxLength={100}
      />

      <select value={values.listingType} onChange={(e) => set('listingType', e.target.value)}>
        <option value="">Buy or rent</option>
        <option value="sale">For sale</option>
        <option value="rent">For rent</option>
      </select>

      <select value={values.category} onChange={(e) => set('category', e.target.value)}>
        <option value="">All categories</option>
        {categories.map((c) => (
          <option key={c.documentId} value={c.slug}>
            {c.name}
          </option>
        ))}
      </select>

      <select value={values.city} onChange={(e) => set('city', e.target.value)}>
        <option value="">All cities</option>
        {cities.map((c) => (
          <option key={c.documentId} value={c.name}>
            {c.name}
          </option>
        ))}
      </select>

      <input
        type="number"
        min="0"
        placeholder="Min price"
        value={values.minPrice}
        onChange={(e) => set('minPrice', e.target.value)}
      />
      <input
        type="number"
        min="0"
        placeholder="Max price"
        value={values.maxPrice}
        onChange={(e) => set('maxPrice', e.target.value)}
      />

      <select value={values.bedrooms} onChange={(e) => set('bedrooms', e.target.value)}>
        <option value="">Any bedrooms</option>
        <option value="1">1+ bedrooms</option>
        <option value="2">2+ bedrooms</option>
        <option value="3">3+ bedrooms</option>
        <option value="4">4+ bedrooms</option>
      </select>

      <select value={values.sort} onChange={(e) => set('sort', e.target.value)}>
        <option value="">Newest first</option>
        <option value="oldest">Oldest first</option>
        <option value="price_asc">Price: low to high</option>
        <option value="price_desc">Price: high to low</option>
        <option value="area_desc">Largest first</option>
        <option value="area_asc">Smallest first</option>
      </select>

      <div className="filter-actions">
        <button type="submit" className="btn">
          Search
        </button>
        <button type="button" className="btn btn-outline" onClick={onClear}>
          Clear
        </button>
      </div>

      {error && <p className="error filter-error">{error}</p>}
    </form>
  );
}