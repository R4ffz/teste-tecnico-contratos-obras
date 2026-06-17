import { api } from '../lib/api';

export type CompanyUser = {
  id: string;
  name: string;
  email: string;
  role: 'ADMIN' | 'GESTOR' | 'OPERADOR';
  active: boolean;
  createdAt: string;
};

export async function listUsers(): Promise<CompanyUser[]> {
  const { data } = await api.get<{ users: CompanyUser[] }>('/users');
  return data.users;
}

export async function createUser(payload: {
  name: string;
  email: string;
  password: string;
  role?: string;
}): Promise<CompanyUser> {
  const { data } = await api.post<{ user: CompanyUser }>('/users', payload);
  return data.user;
}

export async function updateUser(
  id: string,
  payload: { name?: string; role?: string; active?: boolean },
): Promise<CompanyUser> {
  const { data } = await api.patch<{ user: CompanyUser }>(`/users/${id}`, payload);
  return data.user;
}

export async function deactivateUser(id: string) {
  await api.delete(`/users/${id}`);
}
