import api from './api';

export const sendAIChatMessage = async (message) => {
  const { data } = await api.post('/ai/chat', { message });
  return data;
};

export const getAIChatHistory = async () => {
  const { data } = await api.get('/ai/history');
  return data;
};
