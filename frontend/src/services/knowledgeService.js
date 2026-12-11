import api from './api';

export const getKnowledgeDocs = async (category) => {
  const params = category && category !== 'All' ? { category } : {};
  const { data } = await api.get('/knowledge', { params });
  return data;
};

export const searchKnowledgeDocs = async (query) => {
  const { data } = await api.get('/knowledge/search', { params: { q: query } });
  return data;
};

export const createKnowledgeDoc = async (payload) => {
  const { data } = await api.post('/knowledge', payload);
  return data;
};

export const deleteKnowledgeDoc = async (id) => {
  const { data } = await api.delete(`/knowledge/${id}`);
  return data;
};
