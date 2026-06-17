import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';

export function ProtectedRoute() {
  const authenticated = useAuthStore((state) => Boolean(state.accessToken));
  if (!authenticated) return <Navigate to="/login" replace />;
  return <Outlet />;
}
