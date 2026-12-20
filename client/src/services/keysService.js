import { api } from '../utils/api';

export async function registerKeys(payload) {
  const { data } = await api.post('/api/keys', payload);
  return data;
}

export async function fetchMyKeyMaterial() {
  const { data } = await api.get('/api/keys/me');
  return data;
}