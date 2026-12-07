import axios from 'axios';

export const getErrorMessage = (err: unknown, fallback = 'Something went wrong.'): string => {
  if (axios.isAxiosError(err)) {
    if (err.response?.status === 403) return 'You do not have permission to do that.';
    const msg = err.response?.data?.error?.message;
    if (typeof msg === 'string') return msg;
  }
  return fallback;
};