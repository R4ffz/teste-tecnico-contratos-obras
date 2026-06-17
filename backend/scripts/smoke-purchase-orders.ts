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

    const obra = await prisma.obra.findFirst({ where: { company: { users: { some: { email: 'admin@aurora.local' } } } } });
    assert(obra, 'obra de demonstração encontrada');

    const created = await readJson(
      await fetch(`${base}/purchase-orders`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          obraId: obra!.id,
          supplierName: 'Depósito Teste',
          items: [
            { description: 'Cimento', quantity: 2, unit: 'sc', unitPrice: 100 },
            { description: 'Areia', quantity: 3, unitPrice: 50 },
          ],
        }),
      }),
    );
    assert(created.status === 201, `criar O.C. (${created.status})`);
    const po = created.body.purchaseOrder as Record<string, unknown>;
    assert(String(po.number).startsWith('OC-'), 'numero sequencial gerado');
    assert(Number(po.total) === 350, 'total calculado pelo servidor (2*100 + 3*50)');
    assert(po.status === 'RASCUNHO', 'status inicial RASCUNHO');
    assert(Boolean(po.cnpjPagador), 'cnpj pagador default da empresa');
    const poId = po.id as string;

    const created2 = await readJson(
      await fetch(`${base}/purchase-orders`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ obraId: obra!.id, items: [{ description: 'Brita', quantity: 1, unitPrice: 10 }] }),
      }),
    );
    assert((created2.body.purchaseOrder as Record<string, unknown>).number !== po.number, 'numeros sequenciais distintos');

    const list = await readJson(await fetch(`${base}/purchase-orders?obraId=${obra!.id}`, { headers: auth }));
    assert((list.body.purchaseOrders as unknown[]).length >= 2, 'lista por obra');

    const updated = await readJson(
      await fetch(`${base}/purchase-orders/${poId}`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ items: [{ description: 'Cimento', quantity: 5, unitPrice: 100 }] }),
      }),
    );
    assert(Number((updated.body.purchaseOrder as Record<string, unknown>).total) === 500, 'update recalcula total');

    const emit = await readJson(await fetch(`${base}/purchase-orders/${poId}/emit`, { method: 'POST', headers: auth }));
    assert(emit.status === 200 && (emit.body.purchaseOrder as Record<string, unknown>).status === 'EMITIDA', 'emitir O.C.');
    assert((emit.body.purchaseOrder as Record<string, unknown>).issuedAt !== null, 'issuedAt definido na emissao');

    const editAfterEmit = await fetch(`${base}/purchase-orders/${poId}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ supplierName: 'Outro' }),
    });
    assert(editAfterEmit.status === 409, `editar apos emitir deve 409 (${editAfterEmit.status})`);

    const approve = await readJson(
      await fetch(`${base}/purchase-orders/${poId}/status`, { method: 'POST', headers, body: JSON.stringify({ status: 'APROVADA' }) }),
    );
    assert((approve.body.purchaseOrder as Record<string, unknown>).status === 'APROVADA', 'EMITIDA -> APROVADA');

    const conclude = await readJson(
      await fetch(`${base}/purchase-orders/${poId}/status`, { method: 'POST', headers, body: JSON.stringify({ status: 'CONCLUIDA' }) }),
    );
    assert((conclude.body.purchaseOrder as Record<string, unknown>).status === 'CONCLUIDA', 'APROVADA -> CONCLUIDA');

    const invalid = await fetch(`${base}/purchase-orders/${poId}/status`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ status: 'APROVADA' }),
    });
    assert(invalid.status === 409, `transicao invalida deve 409 (${invalid.status})`);

    const delEmitted = await fetch(`${base}/purchase-orders/${poId}`, { method: 'DELETE', headers: auth });
    assert(delEmitted.status === 409, `excluir O.C. nao-rascunho deve 409 (${delEmitted.status})`);

    const auditEmit = await prisma.auditLog.findFirst({ where: { action: 'purchase_order.emitted', entityId: poId } });
    assert(auditEmit, 'audit de emissao registrado');

    const stamp = Date.now();
    const register = await readJson(
      await fetch(`${base}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ companyName: `Empresa OC ${stamp}`, name: 'Admin OC', email: `adminoc_${stamp}@x.local`, password: 'senha123' }),
      }),
    );
    const otherHeaders = { Authorization: `Bearer ${register.body.accessToken as string}`, 'Content-Type': 'application/json' };

    const crossGet = await fetch(`${base}/purchase-orders/${poId}`, { headers: otherHeaders });
    assert(crossGet.status === 404, `cross-tenant get deve 404 (${crossGet.status})`);

    const crossCreate = await fetch(`${base}/purchase-orders`, {
      method: 'POST',
      headers: otherHeaders,
      body: JSON.stringify({ obraId: obra!.id, items: [{ description: 'x', quantity: 1, unitPrice: 1 }] }),
    });
    assert(crossCreate.status === 400, `criar O.C. com obra de outra empresa deve 400 (${crossCreate.status})`);

    console.log('SMOKE PURCHASE ORDERS: OK — geração, emissão e transições validadas.');
  } finally {
    server.close();
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
