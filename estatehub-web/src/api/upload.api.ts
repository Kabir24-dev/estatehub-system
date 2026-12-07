import api from './axios';
import type { StrapiImage } from '../types/property';

// All files go in one request, under the field name "files"
export const uploadImages = async (files: File[]): Promise<StrapiImage[]> => {
  const formData = new FormData();
  files.forEach((f) => formData.append('files', f));
  // Don't set Content-Type yourself; the browser adds the boundary
  const res = await api.post<StrapiImage[]>('/upload', formData);
  return res.data;
};