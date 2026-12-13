import api from './api.js';

export const createIssue = async (data) => {
  const response = await api.post('/issues', data);
  return response.data;
};

export const getMyIssues = async (config = {}) => {
  const response = await api.get('/issues', config);
  return response.data;
};

export const getIssueById = async (id, config = {}) => {
  const response = await api.get(`/issues/${id}`, config);
  return response.data;
};

export const updateIssue = async (id, data) => {
  const response = await api.patch(`/issues/${id}`, data);
  return response.data;
};

export const deleteIssue = async (id) => {
  const response = await api.delete(`/issues/${id}`);
  return response.data;
};

const issueService = {
  createIssue,
  getMyIssues,
  getIssueById,
  updateIssue,
  deleteIssue,
};

export default issueService;
