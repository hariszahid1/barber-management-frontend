import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 20000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || '';
    // Expired/invalid session or suspended account: drop the session everywhere
    if (status === 401 && localStorage.getItem('token') && !url.startsWith('/auth/login')) {
      localStorage.removeItem('token');
      window.dispatchEvent(new CustomEvent('auth:expired', { detail: error.response?.data?.message }));
    }
    const message =
      error.response?.data?.message ||
      (error.code === 'ECONNABORTED' ? 'The server took too long to respond' : null) ||
      (!error.response ? 'Cannot reach the server. Check your connection.' : null) ||
      error.message ||
      'Request failed';
    const err = new Error(message);
    err.status = status;
    return Promise.reject(err);
  }
);

export default api;
