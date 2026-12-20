import api from './api';

// Each function returns the `data` field of the API envelope.
// The session token is never returned to JavaScript: the server sets it in an HttpOnly cookie.

export const login = async (credentials) => {
  const { data } = await api.post('/auth/login', credentials);
  return data.data; // { user }
};

export const register = async (details) => {
  const { data } = await api.post('/auth/register', details);
  return data.data; // { user }
};

export const logout = async () => {
  await api.post('/auth/logout');
};

export const getCurrentUser = async () => {
  const { data } = await api.get('/auth/me');
  return data.data.user;
};
