import { api } from '../lib/api';

export async function uploadFile(entityType: string, entityId: string, file: File) {
  const form = new FormData();
  form.append('entityType', entityType);
  form.append('entityId', entityId);
  form.append('file', file);
  const { data } = await api.post('/uploads', form);
  return data.upload;
}

export async function downloadUpload(id: string, name: string) {
  const response = await api.get(`/uploads/${id}/download`, { responseType: 'blob' });
  const url = URL.createObjectURL(response.data as Blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export async function deleteUpload(id: string) {
  await api.delete(`/uploads/${id}`);
}
