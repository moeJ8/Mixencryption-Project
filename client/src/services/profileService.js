import { api } from '../utils/api';

/**
 * @param {File} file
 * @param {{ onUploadProgress?: (uploadPercent: number) => void, onUploadBytesComplete?: () => void }} [handlers]
 */
export async function uploadProfileAvatar(file, handlers = {}) {
  const { onUploadProgress, onUploadBytesComplete } = handlers;
  const formData = new FormData();
  formData.append('avatar', file);
  let bytesComplete = false;

  const { data } = await api.post('/api/users/me/avatar', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: (event) => {
      if (!event.total) return;
      const uploadPercent = Math.min(100, Math.round((event.loaded / event.total) * 100));
      onUploadProgress?.(uploadPercent);
      if (event.loaded >= event.total && !bytesComplete) {
        bytesComplete = true;
        onUploadBytesComplete?.();
      }
    },
  });
  return data;
}

export async function removeProfileAvatar() {
  const { data } = await api.delete('/api/users/me/avatar');
  return data;
}

export async function fetchMyVaultSummary() {
  const { data } = await api.get('/api/users/me/vault-summary');
  return data;
}

/** @param {{ name: string, username: string, email: string }} payload */
export async function updateMyProfile(payload) {
  const { data } = await api.patch('/api/users/me', payload);
  return data;
}

/** @param {{ currentPassword: string, newPassword: string, confirmPassword: string }} payload */
export async function changeAccountPassword(payload) {
  const { data } = await api.post('/api/users/me/change-password', payload);
  return data;
}

/** @param {{ password: string, confirmPassword: string }} payload */
export async function setAccountPassword(payload) {
  const { data } = await api.post('/api/users/me/account-password', payload);
  return data;
}
