import axios from 'axios';

export const TOKEN_STORAGE_KEY = 'campusfix_token';

export const getStoredToken = () => localStorage.getItem(TOKEN_STORAGE_KEY);

export const setStoredToken = (token) => {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  }
};

export const clearStoredToken = () => {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
};

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    const token = getStoredToken();
    const existingAuth =
      config.headers?.get?.('Authorization') ??
      config.headers?.Authorization ??
      config.headers?.authorization;

    if (token && !existingAuth) {
      if (typeof config.headers?.set === 'function') {
        config.headers.set('Authorization', `Bearer ${token}`);
      } else {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status ?? null;
    const message =
      error.response?.data?.message ||
      error.message ||
      'An unexpected network error occurred.';

    const normalizedError = new Error(message);
    normalizedError.status = status;
    normalizedError.code = error.code ?? null;
    normalizedError.isCanceled = axios.isCancel(error);
    normalizedError.data = error.response?.data ?? null;

    return Promise.reject(normalizedError);
  }
);

export default api;
