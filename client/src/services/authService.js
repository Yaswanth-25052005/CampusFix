import api from './api.js';

export const register = async (userData) => {
  const response = await api.post('/auth/register', userData);
  return response.data;
};

export const login = async (credentials) => {
  const response = await api.post('/auth/login', credentials);
  return response.data;
};

export const getMe = async (config = {}) => {
  const response = await api.get('/auth/me', config);
  return response.data;
};

const authService = {
  register,
  login,
  getMe,
};

export default authService;
