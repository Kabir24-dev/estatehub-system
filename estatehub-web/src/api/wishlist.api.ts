import api from './axios';
import type { WishlistEntry } from '../types/account';

const POPULATE =
  'populate[property][populate][0]=images&populate[property][populate][1]=location.city';

export const getWishlist = async (): Promise<WishlistEntry[]> => {
  const res = await api.get<{ data: WishlistEntry[] }>(
    `/wishlists?${POPULATE}&sort=createdAt:desc&pagination[pageSize]=50`
  );
  return res.data.data;
};

export const addToWishlist = async (propertyId: string): Promise<WishlistEntry> => {
  const res = await api.post<{ data: WishlistEntry }>('/wishlists', {
    data: { property: propertyId },
  });
  return res.data.data;
};

export const removeFromWishlist = async (entryId: string): Promise<void> => {
  await api.delete(`/wishlists/${entryId}`);
};