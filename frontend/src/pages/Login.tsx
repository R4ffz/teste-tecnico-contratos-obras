import { FormEvent, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { login } from '../api/auth';
import { Button, Input } from '../components/ui';
import { apiError } from '../lib/format';
import { useAuthStore } from '../stores/authStore';

export function Login() {
  const navigate = useNavigate();
  const setSession = useAuthStore((state) => state.setSession);
  const authenticated = useAuthStore((state) => Boolean(state.accessToken));
  const [email, setEmail] = useState('admin@aurora.local');
  const [password, setPassword] = useState('senha123');
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(false);

  if (authenticated) return <Navigate to="/dashboard" replace />;

  async function submit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(undefined);
    try {
      const result = await login(email, password);
      setSession(result.user, result.accessToken, result.refreshToken);
      navigate('/dashboard');
    } catch (err) {
      setError(apiError(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-ink-900 p-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-md bg-signature-500 font-display text-xl font-bold text-paper">
            C
          </span>
          <div className="font-display text-lg font-semibold text-paper">Contratos &amp; Obras</div>
        </div>
        <form onSubmit={submit} className="space-y-4 rounded-xl border border-ink-700 bg-surface p-6 shadow-pop">
          <h1 className="text-lg font-semibold">Entrar</h1>
          <Input
            label="E-mail"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
          <Input
            label="Senha"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
          {error ? <p className="text-sm text-vencido">{error}</p> : null}
          <Button type="submit" disabled={loading} className="w-full">
            {loading ? 'Entrando...' : 'Entrar'}
          </Button>
          <p className="text-xs text-ink-400">Demonstração: admin@aurora.local / senha123</p>
        </form>
      </div>
    </div>
  );
}
