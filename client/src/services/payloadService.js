import { api } from '../utils/api';

export async function createPayload(body) {
  const { data } = await api.post('/api/payloads', body);
  return data;
}

export async function listPayloads() {
  const { data } = await api.get('/api/payloads');
  return data.items;
}

export async function getPayload(id) {
  const { data } = await api.get(`/api/payloads/${id}`);
  return data;
}

export async function deletePayload(id) {
  await api.delete(`/api/payloads/${id}`);
}

export async function recordCryptoEvent(action, status, details = '') {
  await api.post('/api/payloads/events', { action, status, details });
}