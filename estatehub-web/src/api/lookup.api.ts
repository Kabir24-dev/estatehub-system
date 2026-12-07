import api from './axios';
import type { Category, City, Location } from '../types/property';

export const getCategories = async (): Promise<Category[]> => {
  const res = await api.get<{ data: Category[] }>('/categories?pagination[pageSize]=50');
  return res.data.data;
};

export const getCities = async (): Promise<City[]> => {
  const res = await api.get<{ data: City[] }>('/cities?pagination[pageSize]=100');
  return res.data.data;
};

export const getLocations = async (): Promise<Location[]> => {
  const res = await api.get<{ data: Location[] }>(
    '/locations?populate=city&sort=area:asc&pagination[pageSize]=100'
  );
  return res.data.data;
};