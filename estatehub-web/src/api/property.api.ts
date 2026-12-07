import api from './axios';
import type { Pagination, Property } from '../types/property';

export interface PropertyListResult {
  items: Property[];
  pagination: Pagination;
}

// params are already validated by the form; the server validates again
export const searchProperties = async (params: URLSearchParams): Promise<PropertyListResult> => {
  const res = await api.get<{ data: Property[]; meta: { pagination: Pagination } }>(
    `/properties/search?${params.toString()}`
  );
  return { items: res.data.data, pagination: res.data.meta.pagination };
};

const DETAIL_POPULATE =
  'populate[0]=category&populate[1]=location.city&populate[2]=images&populate[3]=documents&populate[4]=agent';

export const getProperty = async (id: string): Promise<Property> => {
  const res = await api.get<{ data: Property }>(`/properties/${id}?${DETAIL_POPULATE}`);
  return res.data.data;
};