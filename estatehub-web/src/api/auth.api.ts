import api from './axios';
import type { AuthResponse, RegisterPayload, User } from '../types/user';

export const loginRequest = async (identifier: string, password: string): Promise<AuthResponse> => {
  const res = await api.post<AuthResponse>('/auth/local', { identifier, password });
  return res.data;
};

export const registerRequest = async (payload: RegisterPayload): Promise<AuthResponse> => {
  const res = await api.post<AuthResponse>('/auth/local/register', payload);
  return res.data;
};

// /users/me cannot return the role in Strapi 5, so use our own /profile endpoint
export const getMe = async (): Promise<User> => {
  const res = await api.get<{ data: User }>('/profile');
  return res.data.data;
};