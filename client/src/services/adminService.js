import api from './api.js';

export const getAllIssues = async (params = {}, config = {}) => {
  const cleanParams = {};
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      cleanParams[key] = value;
    }
  }

  const response = await api.get('/admin/issues', {
    ...config,
    params: cleanParams,
  });
  return response.data;
};

export const getIssueById = async (id, config = {}) => {
  const response = await api.get(`/admin/issues/${id}`, config);
  return response.data;
};

export const updateIssueStatus = async (id, data) => {
  const response = await api.patch(`/admin/issues/${id}/status`, data);
  return response.data;
};

const adminService = {
  getAllIssues,
  getIssueById,
  updateIssueStatus,
};

export default adminService;
