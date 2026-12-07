import api from './axios';

export interface Summary {
  inquiries: number;
  appointments: number;
}

export const getSummary = async (): Promise<Summary> => {
  const res = await api.get<{ data: Summary }>('/profile/summary');
  return res.data.data;
};

export const updateProfile = async (data: { username?: string; phone?: string }): Promise<void> => {
  await api.put('/profile', { data });
};

export const uploadAvatar = async (file: File): Promise<string | null> => {
  const formData = new FormData();
  formData.append('avatar', file); // the field name must be "avatar"
  const res = await api.post<{ data: { avatarUrl: string | null } }>('/profile/avatar', formData);
  return res.data.data.avatarUrl;
};

export const removeAvatar = async (): Promise<void> => {
  await api.delete('/profile/avatar');
};