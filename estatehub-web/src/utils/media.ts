// VITE_API_URL = http://localhost:1337/api  ->  http://localhost:1337
const BASE = String(import.meta.env.VITE_API_URL).replace(/\/api\/?$/, '');

export const mediaUrl = (url?: string | null): string | null => {
  if (!url) return null;
  return url.startsWith('http') ? url : `${BASE}${url}`;
};