import api from './api';

export const createTicket = async (payload) => {
  const { data } = await api.post('/tickets', payload);
  return data;
};

export const getTickets = async (params = {}) => {
  const { data } = await api.get('/tickets', { params });
  return data;
};

export const getTicketById = async (id) => {
  const { data } = await api.get(`/tickets/${id}`);
  return data;
};

export const updateTicket = async (id, payload) => {
  const { data } = await api.put(`/tickets/${id}`, payload);
  return data;
};

export const deleteTicket = async (id) => {
  const { data } = await api.delete(`/tickets/${id}`);
  return data;
};

export const updateTicketStatus = async (id, payload) => {
  const { data } = await api.patch(`/tickets/${id}/status`, payload);
  return data;
};

export const assignTicket = async (id, assignedAgent) => {
  const { data } = await api.patch(`/tickets/${id}/assign`, { assignedAgent });
  return data;
};
