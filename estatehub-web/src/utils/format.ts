const money = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

export const formatPrice = (price: number, listingType?: string): string =>
  listingType === 'rent' ? `${money.format(price)} / month` : money.format(price);

export const formatDate = (value: string): string => {
  const d = new Date(value.length === 10 ? `${value}T00:00:00` : value);
  return Number.isNaN(d.getTime())
    ? value
    : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

const toISO = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const daysFromTodayISO = (days: number): string => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return toISO(d);
};