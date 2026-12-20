import api from './api';

export const listApplications = async (params) => {
  const { data } = await api.get('/applications', { params });
  return { items: data.data, meta: data.meta };
};

export const getApplication = async (id) => {
  const { data } = await api.get(`/applications/${id}`);
  return data.data.application;
};

export const createApplication = async (payload) => {
  const { data } = await api.post('/applications', payload);
  return data.data.application;
};

export const updateApplication = async (id, payload) => {
  const { data } = await api.put(`/applications/${id}`, payload);
  return data.data.application;
};

export const deleteApplication = async (id) => {
  const { data } = await api.delete(`/applications/${id}`);
  return data.data;
};
