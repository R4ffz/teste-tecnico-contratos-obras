import { AddressInfo } from 'node:net';
import { createApp } from '../src/app';
import { prisma } from '../src/config/prisma';
import { toCsv } from '../src/lib/csv';

const app = createApp();

function assert(condition: unknown, message: string) {
  if (!condition) throw new Error(`FALHA: ${message}`);
}

async function readJson(response: Response) {
  const body = await response.json().catch(() => ({}));
  return { status: response.status, body } as { status: number; body: Record<string, unknown> };
}

function addDays(days: number): Date {
  return new Date(Date.now() + days * 86_400_000);
}

function unitTests() {
  const csv = toCsv(['Col'], [['=SUM(A1)'], ['-50'], ['x,y'], ['li"ne']]);
  assert(csv.includes("'=SUM(A1)"), 'CSV neutraliza injeção de fórmula');
  assert(csv.includes('"x,y"'), 'CSV cita campos com vírgula');
  assert(csv.includes('"li""ne"'), 'CSV escapa aspas');
  assert(csv.split('\r\n')[0] === 'Col', 'CSV cabeçalho');
  assert(csv.includes('\n-50'), 'CSV não corrompe número negativo');
}

async function main() {
  unitTests();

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
    const companyId = (login.body.user as Record<string, unknown>).companyId as string;

    const metrics = await readJson(await fetch(`${base}/dashboard/metrics`, { headers: auth }));
    assert(metrics.status === 200, `metrics (${metrics.status})`);
    const contracts = metrics.body.contracts as Record<string, unknown>;
    const obras = metrics.body.obras as Record<string, unknown>;
    const pos = metrics.body.purchaseOrders as Record<string, unknown>;
    assert(contracts.total === 3, 'contratos total real (seed=3)');
    assert((contracts.byStatus as Record<string, number>).RASCUNHO === 1, 'contratos rascunho real');
    assert(contracts.valueMensal === 18500 && contracts.valueTotal === 240000, 'valor mensal/total reais');
    assert(obras.total === 1 && obras.budgetPlanned === 240000 && obras.realized === 55200, 'obras orçado/realizado reais');
    assert(obras.variance === 184800, 'desvio de orçamento real');
    assert((pos.byStatus as Record<string, number>).APROVADA === 1 && pos.grandTotal === 14800, 'O.C. métricas reais');

    const newContract = await prisma.contract.create({
      data: { companyId, title: 'Vencendo Dash', type: 'LOCACAO', status: 'VIGENTE', counterpartyName: 'Cliente X', value: 1000, valueType: 'MENSAL', endDate: addDays(10) },
    });
    const overrunObra = await prisma.obra.create({
      data: { companyId, name: 'Obra Estouro', status: 'EXECUCAO', budgetPlanned: 100 },
    });
    await prisma.obraCusto.create({
      data: { obraId: overrunObra.id, categoria: 'MATERIAL', description: 'Excesso', amount: 200, date: new Date() },
    });

    const metrics2 = await readJson(await fetch(`${base}/dashboard/metrics`, { headers: auth }));
    const alerts = metrics2.body.alerts as Record<string, Record<string, unknown>[]>;
    assert(alerts.contractsExpiring.some((c) => c.id === newContract.id), 'alerta de vigência inclui contrato vencendo');
    assert(alerts.budgetOverruns.some((o) => o.obraId === overrunObra.id), 'alerta de estouro de orçamento');

    const csvReport = await fetch(`${base}/reports/contracts?format=csv`, { headers: auth });
    assert(csvReport.status === 200, `relatório CSV (${csvReport.status})`);
    assert((csvReport.headers.get('content-type') ?? '').includes('text/csv'), 'content-type CSV');
    const csvText = await csvReport.text();
    assert(csvText.includes('Título') && csvText.includes('Parte Relacionada'), 'CSV contratos com cabeçalho');

    const jsonReport = await readJson(await fetch(`${base}/reports/obras`, { headers: auth }));
    assert(Array.isArray(jsonReport.body.items), 'relatório JSON de obras');
    for (const path of ['custos', 'purchase-orders']) {
      const r = await fetch(`${base}/reports/${path}?format=csv`, { headers: auth });
      assert(r.status === 200, `relatório ${path} CSV (${r.status})`);
    }
    const filtered = await readJson(await fetch(`${base}/reports/contracts?status=RASCUNHO`, { headers: auth }));
    assert((filtered.body.items as Record<string, unknown>[]).every((c) => c.status === 'RASCUNHO'), 'filtro de relatório por status');

    const settings = await readJson(await fetch(`${base}/settings`, { headers: auth }));
    assert(settings.status === 200, `settings (${settings.status})`);
    const reference = settings.body.reference as Record<string, string[]>;
    assert(reference.contractTypes.includes('OBRA') && reference.costCategories.includes('IMPREVISTO'), 'parametrização: enums de referência');
    const params = settings.body.params as Record<string, unknown>;
    assert(params.contractExpiryAlertDays === 30, 'parametrização: default de alerta');
    assert((params.payerCnpjs as string[]).length >= 1, 'parametrização: CNPJ pagador da empresa');

    const patched = await readJson(
      await fetch(`${base}/settings`, { method: 'PATCH', headers, body: JSON.stringify({ contractExpiryAlertDays: 15, payerCnpjs: ['11.111.111/0001-11'] }) }),
    );
    assert((patched.body.params as Record<string, unknown>).contractExpiryAlertDays === 15, 'parametrização atualizada');
    const settingsAudit = await prisma.auditLog.findFirst({ where: { action: 'settings.updated', companyId } });
    assert(settingsAudit, 'audit de parametrização');

    const opLogin = await readJson(
      await fetch(`${base}/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'operador@aurora.local', password: 'senha123' }) }),
    );
    const opPatch = await fetch(`${base}/settings`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${opLogin.body.accessToken as string}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ contractExpiryAlertDays: 5 }),
    });
    assert(opPatch.status === 403, `operador não altera parametrização (${opPatch.status})`);

    const stamp = Date.now();
    const register = await readJson(
      await fetch(`${base}/auth/register`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ companyName: `Empresa Dash ${stamp}`, name: 'Admin Dash', email: `admindash_${stamp}@x.local`, password: 'senha123' }) }),
    );
    const otherMetrics = await readJson(
      await fetch(`${base}/dashboard/metrics`, { headers: { Authorization: `Bearer ${register.body.accessToken as string}` } }),
    );
    assert((otherMetrics.body.contracts as Record<string, unknown>).total === 0, 'dashboard isolado por empresa (zeros)');
    assert((otherMetrics.body.obras as Record<string, unknown>).total === 0, 'obras isoladas por empresa');

    console.log('SMOKE DASHBOARD/REPORTS/SETTINGS: OK — métricas reais, CSV, parametrização e isolamento validados.');
  } finally {
    server.close();
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
