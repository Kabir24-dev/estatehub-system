import api from './axios';
import type { Pagination, Property } from '../types/property';
import type { AdminAgent, AdminApplication, AdminStats, AdminUser } from '../types/admin';

export const getStats = async (): Promise<AdminStats> => {
  const res = await api.get<{ data: AdminStats }>('/admin-panel/stats');
  return res.data.data;
};

export const listUsers = async (opts: { page: number; q: string; role: string }) => {
  const params = new URLSearchParams({ page: String(opts.page), pageSize: '10' });
  if (opts.q) params.set('q', opts.q);
  if (opts.role) params.set('role', opts.role);
  const res = await api.get<{ data: AdminUser[]; meta: { pagination: Pagination } }>(
    `/admin-panel/users?${params.toString()}`
  );
  return { items: res.data.data, pagination: res.data.meta.pagination };
};

export const setUserRole = async (
  userId: string,
  role: 'customer' | 'agent',
  extra?: { fullName: string; phone: string }
): Promise<void> => {
  await api.put(`/admin-panel/users/${userId}/role`, { data: { role, ...extra } });
};

export const listAgents = async (opts: { page: number; q: string }) => {
  const params = new URLSearchParams({ page: String(opts.page), pageSize: '10' });
  if (opts.q) params.set('q', opts.q);
  const res = await api.get<{ data: AdminAgent[]; meta: { pagination: Pagination } }>(
    `/admin-panel/agents?${params.toString()}`
  );
  return { items: res.data.data, pagination: res.data.meta.pagination };
};

export const getAgentProperties = async (agentId: string): Promise<Property[]> => {
  const res = await api.get<{ data: Property[] }>(`/admin-panel/agents/${agentId}/properties`);
  return res.data.data;
};

export const listApplications = async (status: string): Promise<AdminApplication[]> => {
  const query = status ? `?status=${status}` : '';
  const res = await api.get<{ data: AdminApplication[] }>(`/admin-panel/applications${query}`);
  return res.data.data;
};

export const decideApplication = async (
  id: string,
  status: 'approved' | 'rejected',
  adminNote?: string
): Promise<void> => {
  await api.put(`/admin-panel/applications/${id}`, { data: { status, adminNote } });
};