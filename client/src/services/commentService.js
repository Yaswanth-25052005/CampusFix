import api from './api.js';

const resolveCommentsPath = (issueId, scope = 'student') =>
  scope === 'admin'
    ? `/admin/issues/${issueId}/comments`
    : `/issues/${issueId}/comments`;

export const getComments = async (issueId, { scope = 'student', signal } = {}) => {
  const path = resolveCommentsPath(issueId, scope);
  const response = await api.get(path, signal ? { signal } : {});
  return response.data;
};

export const addComment = async (issueId, message, { scope = 'student' } = {}) => {
  const path = resolveCommentsPath(issueId, scope);
  const response = await api.post(path, { message });
  return response.data;
};

const commentService = {
  getComments,
  addComment,
};

export default commentService;
