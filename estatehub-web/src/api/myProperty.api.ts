import api from './axios';
import type { Pagination, Property, PropertyPayload } from '../types/property';

const LIST_POPULATE = 'populate[0]=images&populate[1]=category&populate[2]=location.city';

export const getMyProperties = async (page: number, pageSize = 9) => {
  const res = await api.get<{ data: Property[]; meta: { pagination: Pagination } }>(
    `/properties/mine?${LIST_POPULATE}&sort=createdAt:desc` +
      `&pagination[page]=${page}&pagination[pageSize]=${pageSize}`
  );
  return { items: res.data.data, pagination: res.data.meta.pagination };
};

export const createProperty = async (data: PropertyPayload): Promise<Property> => {
  const res = await api.post<{ data: Property }>('/properties', { data });
  return res.data.data;
};

export const updateProperty = async (id: string, data: PropertyPayload): Promise<Property> => {
  const res = await api.put<{ data: Property }>(`/properties/${id}`, { data });
  return res.data.data;
};

export const deleteProperty = async (id: string): Promise<void> => {
  await api.delete(`/properties/${id}`);
};