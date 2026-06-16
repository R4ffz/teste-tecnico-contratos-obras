import { create } from 'zustand';

type User = { id: string; name: string; email: string; companyId: string };

type AuthState = {
  user: User | null;
  token: string | null;
  setAuth: (user: User, token: string) => void;
  logout: () => void;
};

// Store de autenticação. Integração real (login/persistência) entra na Etapa 7.
export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: null,
  setAuth: (user, token) => set({ user, token }),
  logout: () => set({ user: null, token: null }),
}));
