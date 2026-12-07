import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
});

// Attach the JWT to every request except login and register
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('jwt');
  const isAuthCall = config.url?.startsWith('/auth/');
  if (token && !isAuthCall) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// On an expired or invalid token, clear the session and go to login
api.interceptors.response.use(
  (res) => res,
  (err) => {
    const isAuthCall = err.config?.url?.startsWith('/auth/');
    if (err.response?.status === 401 && !isAuthCall) {
      localStorage.removeItem('jwt');
      window.dispatchEvent(new Event('estatehub:unauthorized'));
      if (window.location.pathname !== '/login') window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export default api;