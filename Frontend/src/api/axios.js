import axios from 'axios';

const isLocalHost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
const baseURL = import.meta.env.VITE_API_URL || (isLocalHost ? 'http://localhost:5001/api' : '/api');
const api = axios.create({ baseURL, withCredentials: true });
let accessToken = null;
let refreshRequest = null;

export function setAccessToken(token) {
  accessToken = token;
}

api.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const excludedPaths = ['/auth/login', '/auth/register', '/auth/refresh', '/auth/logout'];
    const isAuthRequest = excludedPaths.some((path) => originalRequest?.url?.endsWith(path));
    if (error.response?.status !== 401 || !originalRequest || originalRequest._retry || isAuthRequest) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;
    try {
      if (!refreshRequest) {
        refreshRequest = axios.post(`${baseURL}/auth/refresh`, {}, { withCredentials: true })
          .then((response) => response.data.accessToken)
          .finally(() => { refreshRequest = null; });
      }
      const token = await refreshRequest;
      setAccessToken(token);
      originalRequest.headers.Authorization = `Bearer ${token}`;
      return api(originalRequest);
    } catch (refreshError) {
      setAccessToken(null);
      window.dispatchEvent(new Event('auth:expired'));
      return Promise.reject(refreshError);
    }
  },
);

export default api;
