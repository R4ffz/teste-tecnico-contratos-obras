import { AddressInfo } from 'node:net';
import { createApp } from '../src/app';
import { prisma } from '../src/config/prisma';
import {
  addDays,
  availableActions,
  classifyManagerStatus,
  computeVigencia,
} from '../src/modules/contracts/contract.calc';

const app = createApp();

function assert(condition: unknown, message: string) {
  if (!condition) throw new Error(`FALHA: ${message}`);
}

async function readJson(response: Response) {
  const body = await response.json().catch(() => ({}));
  return { status: response.status, body } as { status: number; body: Record<string, unknown> };
}

function unitTests() {
  const refA = new Date('2026-01-01T00:00:00Z');
  const vig = computeVigencia(new Date('2026-03-15T00:00:00Z'), refA);
  assert(vig && vig.days === 73 && vig.months === 2 && vig.expired === false, 'computeVigencia dias/meses');
  const vig2 = computeVigencia(new Date('2026-07-01T00:00:00Z'), new Date('2026-06-01T00:00:00Z'));
  assert(vig2 && vig2.days === 30 && vig2.months === 1, 'computeVigencia 1 mes / 30 dias (UTC consistente)');
  assert(computeVigencia(null, refA) === null, 'computeVigencia sem data');

  const ref = new Date('2026-06-01T00:00:00Z');
  assert(classifyManagerStatus({ status: 'VIGENTE', endDate: addDays(ref, 10) }, ref) === 'VENCENDO', 'classifica VENCENDO');
  assert(classifyManagerStatus({ status: 'VIGENTE', endDate: addDays(ref, 60) }, ref) === 'ATIVO', 'classifica ATIVO');
  assert(classifyManagerStatus({ status: 'VIGENTE', endDate: addDays(ref, -5) }, ref) === 'ENCERRADO', 'classifica vencido como ENCERRADO');
  assert(classifyManagerStatus({ status: 'VIGENTE', endDate: ref }, ref) === 'VENCENDO', 'vence hoje continua VENCENDO');

  const today = computeVigencia(ref, ref);
  assert(today && today.days === 0 && today.expired === false, 'vence hoje: 0 dias, nao expirado');
  const past = computeVigencia(addDays(ref, -1), ref);
  assert(past && past.days === -1 && past.expired === true, 'vencido ontem: expirado');

  assert(classifyManagerStatus({ status: 'AGUARDANDO_ASSINATURA', endDate: null }, ref) === 'AGUARDANDO_ASSINATURA', 'classifica AGUARDANDO');
  assert(classifyManagerStatus({ status: 'ENCERRADO', endDate: addDays(ref, 100) }, ref) === 'ENCERRADO', 'status ENCERRADO prevalece');

  assert(availableActions('ATIVO').includes('renew') && availableActions('ATIVO').includes('addendum'), 'acoes de ATIVO');
  assert(JSON.stringify(availableActions('ENCERRADO')) === JSON.stringify(['view']), 'acoes de ENCERRADO');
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
    assert(login.status === 200, `login admin (${login.status})`);
    const companyId = (login.body.user as Record<string, unknown>).companyId as string;
    const auth = { Authorization: `Bearer ${login.body.accessToken as string}` };

    const base400 = addDays(new Date(), 400);
    const base200 = addDays(new Date(), 200);
    const near10 = addDays(new Date(), 10);

    const cAtivo = await prisma.contract.create({
      data: { companyId, title: 'CM Ativo', type: 'LOCACAO', status: 'VIGENTE', counterpartyName: 'Parte Ativa', value: 1000, endDate: base400 },
    });
    const cVencendo = await prisma.contract.create({
      data: { companyId, title: 'CM Vencendo', type: 'SERVICO', status: 'VIGENTE', counterpartyName: 'Parte Vencendo', value: 2000, endDate: near10 },
    });
    const cEncerrado = await prisma.contract.create({
      data: { companyId, title: 'CM Encerrado', type: 'OBRA', status: 'ENCERRADO', counterpartyName: 'Parte Encerrada', terminatedAt: new Date(), terminationReason: 'fim' },
    });
    const cRenew = await prisma.contract.create({
      data: { companyId, title: 'CM Renovar', type: 'LOCACAO', status: 'VIGENTE', counterpartyName: 'Parte Renovar', value: 3000, endDate: base200 },
    });
    const cTerminate = await prisma.contract.create({
      data: { companyId, title: 'CM Encerrar', type: 'SERVICO', status: 'VIGENTE', counterpartyName: 'Parte Encerrar', value: 1500, endDate: base200 },
    });
    const cAddendum = await prisma.contract.create({
      data: { companyId, title: 'CM Aditivo', type: 'OBRA', status: 'VIGENTE', counterpartyName: 'Parte Aditivo', value: 5000, endDate: base200 },
    });

    const manager = await readJson(await fetch(`${base}/contracts/manager`, { headers: auth }));
    assert(manager.status === 200, `painel (${manager.status})`);
    const rows = manager.body.contracts as Record<string, unknown>[];
    const byId = (id: string) => rows.find((r) => r.id === id);
    assert((byId(cAtivo.id) as Record<string, unknown>).managerStatus === 'ATIVO', 'painel classifica ATIVO');
    assert((byId(cVencendo.id) as Record<string, unknown>).managerStatus === 'VENCENDO', 'painel classifica VENCENDO');
    assert((byId(cEncerrado.id) as Record<string, unknown>).managerStatus === 'ENCERRADO', 'painel classifica ENCERRADO');
    const ativoRow = byId(cAtivo.id) as Record<string, unknown>;
    assert((ativoRow.vigencia as Record<string, unknown>).days as number > 0, 'vigencia restante calculada');
    assert(Array.isArray(ativoRow.actions) && (ativoRow.actions as string[]).includes('renew'), 'acoes no painel');

    const filtered = await readJson(await fetch(`${base}/contracts/manager?status=VENCENDO`, { headers: auth }));
    const filteredRows = filtered.body.contracts as Record<string, unknown>[];
    assert(filteredRows.every((r) => r.managerStatus === 'VENCENDO'), 'filtro por status VENCENDO');
    assert(filteredRows.some((r) => r.id === cVencendo.id) && !filteredRows.some((r) => r.id === cAtivo.id), 'filtro inclui/exclui corretamente');

    const expiring = await readJson(await fetch(`${base}/contracts/manager?expiringInDays=30`, { headers: auth }));
    const expRows = expiring.body.contracts as Record<string, unknown>[];
    assert(expRows.some((r) => r.id === cVencendo.id) && !expRows.some((r) => r.id === cAtivo.id), 'filtro vencimento proximo');

    const view = await readJson(await fetch(`${base}/contracts/${cAtivo.id}`, { headers: auth }));
    assert(view.status === 200, `view (${view.status})`);
    assert((view.body.contract as Record<string, unknown>).managerStatus === 'ATIVO', 'view com managerStatus');

    const renew = await readJson(
      await fetch(`${base}/contracts/${cRenew.id}/renew`, {
        method: 'POST',
        headers: { ...auth, 'Content-Type': 'application/json' },
        body: JSON.stringify({ months: 12 }),
      }),
    );
    assert(renew.status === 201, `renovar (${renew.status})`);
    const renewal = renew.body.renewal as Record<string, unknown>;
    assert(renewal.origin === 'RENOVACAO' && renewal.originalContractId === cRenew.id, 'renovacao vinculada ao original');
    const originalAfter = await prisma.contract.findUnique({ where: { id: cRenew.id } });
    assert(originalAfter!.status === 'ENCERRADO', 'original encerrado apos renovacao');
    const renewAudit = await prisma.auditLog.findFirst({ where: { action: 'contract.renewed', entityId: cRenew.id } });
    assert(renewAudit, 'audit de renovacao registrado');

    const terminate = await readJson(
      await fetch(`${base}/contracts/${cTerminate.id}/terminate`, {
        method: 'POST',
        headers: { ...auth, 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: 'Distrato amigavel' }),
      }),
    );
    assert(terminate.status === 200, `encerrar (${terminate.status})`);
    const terminated = await prisma.contract.findUnique({ where: { id: cTerminate.id } });
    assert(terminated!.status === 'ENCERRADO' && terminated!.terminationReason === 'Distrato amigavel' && terminated!.terminatedAt !== null, 'encerramento com motivo e data');

    const addendum = await readJson(
      await fetch(`${base}/contracts/${cAddendum.id}/addendum`, {
        method: 'POST',
        headers: { ...auth, 'Content-Type': 'application/json' },
        body: JSON.stringify({ note: 'Reajuste de valor' }),
      }),
    );
    assert(addendum.status === 201, `aditivo (${addendum.status})`);
    const addendumContract = addendum.body.contract as Record<string, unknown>;
    assert(addendumContract.origin === 'ADITIVO' && addendumContract.originalContractId === cAddendum.id, 'aditivo vinculado ao original');

    const alerts = await readJson(await fetch(`${base}/contracts/manager/alerts?days=30`, { headers: auth }));
    assert(alerts.status === 200, `alertas (${alerts.status})`);
    assert((alerts.body.alerts as Record<string, unknown>[]).some((a) => a.contractId === cVencendo.id), 'alerta inclui contrato vencendo');

    const stamp = Date.now();
    const register = await readJson(
      await fetch(`${base}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ companyName: `Empresa CM ${stamp}`, name: 'Admin CM', email: `admincm_${stamp}@x.local`, password: 'senha123' }),
      }),
    );
    const crossTenant = await fetch(`${base}/contracts/${cAtivo.id}`, {
      headers: { Authorization: `Bearer ${register.body.accessToken as string}` },
    });
    assert(crossTenant.status === 404, `cross-tenant deve 404 (${crossTenant.status})`);

    const addendumOnClosed = await fetch(`${base}/contracts/${cEncerrado.id}/addendum`, {
      method: 'POST',
      headers: { ...auth, 'Content-Type': 'application/json' },
      body: JSON.stringify({ note: 'x' }),
    });
    assert(addendumOnClosed.status === 409, `aditivo sobre encerrado deve 409 (${addendumOnClosed.status})`);

    const cRascunho = await prisma.contract.create({
      data: { companyId, title: 'CM Rascunho', type: 'SERVICO', status: 'RASCUNHO', counterpartyName: 'Parte Rascunho' },
    });
    const renewOnDraft = await fetch(`${base}/contracts/${cRascunho.id}/renew`, {
      method: 'POST',
      headers: { ...auth, 'Content-Type': 'application/json' },
      body: JSON.stringify({ months: 6 }),
    });
    assert(renewOnDraft.status === 409, `renovar rascunho deve 409 (${renewOnDraft.status})`);

    console.log('SMOKE CONTRACT MANAGER: OK — cálculos e ações validados.');
  } finally {
    server.close();
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
