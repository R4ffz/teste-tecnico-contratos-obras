import { AddressInfo } from 'node:net';
import { createApp } from '../src/app';

const app = createApp();

function assert(condition: unknown, message: string) {
  if (!condition) throw new Error(`FALHA: ${message}`);
}

async function readJson(response: Response) {
  const body = await response.json().catch(() => ({}));
  return { status: response.status, body } as { status: number; body: Record<string, unknown> };
}

async function main() {
  const server = app.listen(0);
  const { port } = server.address() as AddressInfo;
  const base = `http://127.0.0.1:${port}/api`;
  const stamp = Date.now();

  try {
    const login = await readJson(
      await fetch(`${base}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'admin@aurora.local', password: 'senha123' }),
      }),
    );
    assert(login.status === 200, `login admin (${login.status})`);
    assert(Boolean(login.body.accessToken && login.body.refreshToken), 'login retorna tokens');
    const loginUser = login.body.user as Record<string, unknown>;
    assert(!('passwordHash' in loginUser), 'login nao expoe passwordHash');
    const companyId = loginUser.companyId as string;
    const accessToken = login.body.accessToken as string;
    const refreshToken = login.body.refreshToken as string;
    const authHeaders = { Authorization: `Bearer ${accessToken}` };

    const badLogin = await fetch(`${base}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@aurora.local', password: 'errada' }),
    });
    assert(badLogin.status === 401, `senha errada deve 401 (${badLogin.status})`);

    const noToken = await fetch(`${base}/users`);
    assert(noToken.status === 401, `rota protegida sem token deve 401 (${noToken.status})`);

    const me = await readJson(await fetch(`${base}/auth/me`, { headers: authHeaders }));
    assert(me.status === 200, `me (${me.status})`);
    assert((me.body.user as Record<string, unknown>).email === 'admin@aurora.local', 'me correto');

    const list = await readJson(await fetch(`${base}/users`, { headers: authHeaders }));
    assert(list.status === 200 && Array.isArray(list.body.users), 'lista usuarios');
    assert(
      (list.body.users as Record<string, unknown>[]).every((u) => !('passwordHash' in u)),
      'lista sem passwordHash',
    );

    const created = await readJson(
      await fetch(`${base}/users`, {
        method: 'POST',
        headers: { ...authHeaders, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Usuário Smoke',
          email: `smoke_${stamp}@aurora.local`,
          password: 'senha123',
          role: 'OPERADOR',
          companyId: 'empresa-falsa-do-body',
        }),
      }),
    );
    assert(created.status === 201, `criar usuario (${created.status})`);
    const createdUser = created.body.user as Record<string, unknown>;
    assert(!('passwordHash' in createdUser), 'create sem passwordHash');
    assert(createdUser.companyId === companyId, 'companyId do body ignorado (usa o do token)');
    const createdId = createdUser.id as string;

    const patched = await readJson(
      await fetch(`${base}/users/${createdId}`, {
        method: 'PATCH',
        headers: { ...authHeaders, 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: 'GESTOR' }),
      }),
    );
    assert(patched.status === 200, `editar usuario (${patched.status})`);
    assert((patched.body.user as Record<string, unknown>).role === 'GESTOR', 'role atualizada');

    const refreshed = await readJson(
      await fetch(`${base}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      }),
    );
    assert(refreshed.status === 200 && Boolean(refreshed.body.accessToken), 'refresh emite token');

    const opLogin = await readJson(
      await fetch(`${base}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'operador@aurora.local', password: 'senha123' }),
      }),
    );
    const opCreate = await fetch(`${base}/users`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${opLogin.body.accessToken as string}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ name: 'X', email: `x_${stamp}@aurora.local`, password: 'senha123' }),
    });
    assert(opCreate.status === 403, `operador criar usuario deve 403 (${opCreate.status})`);

    const register = await readJson(
      await fetch(`${base}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyName: `Empresa Smoke ${stamp}`,
          name: 'Admin Dois',
          email: `admin2_${stamp}@dois.local`,
          password: 'senha123',
        }),
      }),
    );
    assert(register.status === 201, `register empresa 2 (${register.status})`);
    const otherToken = register.body.accessToken as string;

    const crossTenant = await fetch(`${base}/users/${createdId}`, {
      headers: { Authorization: `Bearer ${otherToken}` },
    });
    assert(crossTenant.status === 404, `cross-tenant deve 404 (${crossTenant.status})`);

    const selfDeactivate = await fetch(`${base}/users/${loginUser.id as string}`, {
      method: 'PATCH',
      headers: { ...authHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({ active: false }),
    });
    assert(selfDeactivate.status === 400, `admin nao pode se auto-desativar via PATCH (${selfDeactivate.status})`);

    console.log('SMOKE AUTH: OK — todos os fluxos passaram.');
  } finally {
    server.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
