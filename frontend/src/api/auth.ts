import { api } from '../lib/api';
import { SessionUser } from '../stores/authStore';

export type LoginResponse = { user: SessionUser; accessToken: string; refreshToken: string };

export async function login(email: string, password: string): Promise<LoginResponse> {
  const { data } = await api.post<LoginResponse>('/auth/login', { email, password });
  return data;
}
