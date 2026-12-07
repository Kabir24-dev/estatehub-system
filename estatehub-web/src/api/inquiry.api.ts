import api from './axios';
import type { Inquiry } from '../types/account';

export const sendInquiry = async (payload: {
  property: string;
  message: string;
  phone?: string;
}): Promise<Inquiry> => {
  const res = await api.post<{ data: Inquiry }>('/inquiries', { data: payload });
  return res.data.data;
};

export const getInquiries = async (): Promise<Inquiry[]> => {
  const res = await api.get<{ data: Inquiry[] }>(
    '/inquiries?populate=property&sort=createdAt:desc&pagination[pageSize]=50'
  );
  return res.data.data;
};

export const updateInquiryStatus = async (
  id: string,
  inquiryStatus: 'new' | 'contacted' | 'closed'
): Promise<void> => {
  await api.put(`/inquiries/${id}`, { data: { inquiryStatus } });
};