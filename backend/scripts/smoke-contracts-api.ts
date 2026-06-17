import { AddressInfo } from 'node:net';
import { createApp } from '../src/app';
import { prisma } from '../src/config/prisma';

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

  try {
    const login = await readJson(
      await fetch(`${base}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'admin@aurora.local', password: 'senha123' }),
      }),
    );
    const auth = { Authorization: `Bearer ${login.body.accessToken as string}` };
    const headers = { ...auth, 'Content-Type': 'application/json' };

    const templates = await readJson(await fetch(`${base}/templates`, { headers: auth }));
    assert(templates.status === 200 && (templates.body.templates as unknown[]).length === 3, 'lista de templates (seed=3)');
    const templateId = (templates.body.templates as Record<string, unknown>[])[0].id as string;

    const template = await readJson(await fetch(`${base}/templates/${templateId}`, { headers: auth }));
    assert(((template.body.template as Record<string, unknown>).fields as unknown[]).length > 0, 'template com campos');

    const created = await readJson(
      await fetch(`${base}/contracts`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ templateId, title: 'Contrato Frontend Smoke', type: 'SERVICO', counterpartyName: 'Cliente Front', value: 1234 }),
      }),
    );
    assert(created.status === 201 && (created.body.contract as Record<string, unknown>).status === 'RASCUNHO', 'criar contrato (RASCUNHO)');

    const list = await readJson(await fetch(`${base}/contracts?page=1&pageSize=5`, { headers: auth }));
    assert(typeof list.body.total === 'number' && Array.isArray(list.body.items), 'lista paginada de contratos');
    assert((list.body.items as Record<string, unknown>[]).every((c) => 'managerStatus' in c && 'vigencia' in c), 'itens com status/vigencia calculados');

    const filtered = await readJson(await fetch(`${base}/contracts?status=RASCUNHO`, { headers: auth }));
    assert((filtered.body.items as Record<string, unknown>[]).some((c) => c.title === 'Contrato Frontend Smoke'), 'filtro por status');

    const search = await readJson(await fetch(`${base}/contracts?q=${encodeURIComponent('Locação')}`, { headers: auth }));
    assert((search.body.items as Record<string, unknown>[]).length >= 1, 'busca por texto');

    const signatures = await readJson(await fetch(`${base}/signatures?status=AGUARDANDO`, { headers: auth }));
    assert(Array.isArray(signatures.body.signatureRequests), 'fila de assinaturas');

    console.log('SMOKE CONTRACTS API: OK — templates, contratos (list/create) e fila de assinaturas.');
  } finally {
    server.close();
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
