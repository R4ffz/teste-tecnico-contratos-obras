import { AddressInfo } from 'node:net';
import { createApp } from '../src/app';
import { prisma } from '../src/config/prisma';
import {
  costSummaryByCategory,
  financialProgress,
  nextMilestones,
  physicalProgress,
} from '../src/modules/obras/obra.calc';

const app = createApp();

function assert(condition: unknown, message: string) {
  if (!condition) throw new Error(`FALHA: ${message}`);
}

async function readJson(response: Response) {
  const body = await response.json().catch(() => ({}));
  return { status: response.status, body } as { status: number; body: Record<string, unknown> };
}

function unitTests() {
  const phys = physicalProgress([
    { phase: 'PLANEJAMENTO', status: 'CONCLUIDA' },
    { phase: 'PLANEJAMENTO', status: 'CONCLUIDA' },
    { phase: 'EXECUCAO', status: 'EM_ANDAMENTO' },
    { phase: 'EXECUCAO', status: 'PENDENTE' },
    { phase: 'EXECUCAO', status: 'PENDENTE' },
  ]);
  assert(phys.total === 5 && phys.done === 2 && phys.percent === 40, 'physicalProgress total/done/percent');
  const planFase = phys.byPhase.find((p) => p.phase === 'PLANEJAMENTO');
  assert(planFase && planFase.percent === 100, 'physicalProgress por fase');

  const fin = financialProgress(100000, [
    { categoria: 'MATERIAL', amount: 25000 },
    { categoria: 'MAO_DE_OBRA', amount: 15000 },
  ]);
  assert(fin.realized === 40000 && fin.variance === 60000 && fin.percentConsumed === 40 && !fin.overBudget, 'financialProgress orcado vs realizado');
  const over = financialProgress(100, [{ categoria: 'MATERIAL', amount: 150 }]);
  assert(over.overBudget === true && over.variance === -50, 'financialProgress estouro');
  const noPlan = financialProgress(null, [{ categoria: 'OUTROS', amount: 10 }]);
  assert(noPlan.percentConsumed === null, 'financialProgress sem orcamento');
  const floatCase = financialProgress(3.3, [
    { categoria: 'MATERIAL', amount: 1.1 },
    { categoria: 'OUTROS', amount: 2.2 },
  ]);
  assert(
    floatCase.realized === 3.3 && floatCase.variance === 0 && floatCase.overBudget === false,
    'financialProgress consistente com decimais (sem falso estouro)',
  );

  const cost = costSummaryByCategory([
    { categoria: 'MATERIAL', amount: 100 },
    { categoria: 'MATERIAL', amount: 50 },
    { categoria: 'MAO_DE_OBRA', amount: 200 },
  ]);
  assert(cost.total === 350 && cost.byCategory.MATERIAL === 150 && cost.byCategory.MAO_DE_OBRA === 200, 'costSummaryByCategory');

  const ref = new Date('2026-06-01T00:00:00Z');
  const milestones = nextMilestones(
    [
      { title: 'A', phase: 'EXECUCAO', dueDate: new Date('2026-06-20T00:00:00Z'), status: 'PENDENTE' },
      { title: 'B', phase: 'PLANEJAMENTO', dueDate: new Date('2026-06-05T00:00:00Z'), status: 'PENDENTE' },
      { title: 'C', phase: 'EXECUCAO', dueDate: new Date('2026-06-10T00:00:00Z'), status: 'CONCLUIDA' },
      { title: 'D', phase: 'ENTREGA', dueDate: null, status: 'PENDENTE' },
    ],
    ref,
  );
  assert(milestones.length === 2 && milestones[0].title === 'B' && milestones[0].daysUntil === 4, 'nextMilestones ordena e exclui concluida/sem data');
}

async function main() {
  unitTests();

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
    const auth = { Authorization: `Bearer ${login.body.accessToken as string}` };
    const headers = { ...auth, 'Content-Type': 'application/json' };

    const contract = await prisma.contract.findFirst({ where: { status: 'VIGENTE' } });
    assert(contract, 'contrato de demonstração encontrado');

    const created = await readJson(
      await fetch(`${base}/obras`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          name: 'Obra Smoke',
          contractId: contract!.id,
          budgetPlanned: 100000,
          seedRoteiro: true,
          address: 'Rua Teste, 100',
        }),
      }),
    );
    assert(created.status === 201, `criar obra (${created.status})`);
    const obraId = (created.body.obra as Record<string, unknown>).id as string;

    const list = await readJson(await fetch(`${base}/obras`, { headers: auth }));
    assert((list.body.obras as unknown[]).some((o) => (o as Record<string, unknown>).id === obraId), 'lista inclui a obra');

    const detail = await readJson(await fetch(`${base}/obras/${obraId}`, { headers: auth }));
    assert(detail.status === 200, `detalhe (${detail.status})`);
    const detailObra = detail.body.obra as Record<string, unknown>;
    const detailSummary = detailObra.summary as Record<string, Record<string, unknown>>;
    assert((detailSummary.physical.total as number) === 12, 'roteiro padrao com 12 etapas');
    assert((detailObra.steps as unknown[]).length === 12, 'etapas retornadas no detalhe');

    const addStep = await readJson(
      await fetch(`${base}/obras/${obraId}/steps`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ phase: 'EXECUCAO', title: 'Etapa extra', dueDate: '2026-09-01' }),
      }),
    );
    assert(addStep.status === 201, `adicionar etapa (${addStep.status})`);
    const stepId = (addStep.body.step as Record<string, unknown>).id as string;

    const patchStep = await readJson(
      await fetch(`${base}/obras/${obraId}/steps/${stepId}`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ status: 'CONCLUIDA' }),
      }),
    );
    assert((patchStep.body.step as Record<string, unknown>).completedAt !== null, 'concluir etapa define completedAt');

    const vistoriaInicial = await readJson(
      await fetch(`${base}/obras/${obraId}/vistorias`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          tipo: 'INICIAL',
          description: 'Estado inicial do local',
          responsible: 'Eng. Responsável',
          checklist: [{ item: 'Paredes', ok: true }],
          photos: [{ filename: `${stamp}-antes.jpg`, path: 'uploads/demo/antes.jpg', mimeType: 'image/jpeg' }],
        }),
      }),
    );
    assert(vistoriaInicial.status === 201, `vistoria inicial (${vistoriaInicial.status})`);
    const vistoriaInicialRec = vistoriaInicial.body.vistoria as Record<string, unknown>;
    const vistoriaInicialId = vistoriaInicialRec.id as string;
    assert(Boolean(vistoriaInicialRec.inspectedAt), 'vistoria registra data (inspectedAt)');

    const vistoriaFinal = await readJson(
      await fetch(`${base}/obras/${obraId}/vistorias`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          tipo: 'FINAL',
          description: 'Estado final',
          conclusion: 'Obra concluída conforme escopo',
          compareToId: vistoriaInicialId,
        }),
      }),
    );
    assert(vistoriaFinal.status === 201, `vistoria final (${vistoriaFinal.status})`);

    const vistorias = await readJson(await fetch(`${base}/obras/${obraId}/vistorias`, { headers: auth }));
    const vInicial = (vistorias.body.vistorias as Record<string, unknown>[]).find((v) => v.id === vistoriaInicialId);
    assert(vInicial && (vInicial.uploads as unknown[]).length === 1, 'vistoria inicial com foto via uploads');

    await fetch(`${base}/obras/${obraId}/custos`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ categoria: 'MATERIAL', description: 'Cimento', amount: 18000, date: '2026-06-10' }),
    });
    await fetch(`${base}/obras/${obraId}/custos`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ categoria: 'MAO_DE_OBRA', description: 'Equipe', amount: 22000, date: '2026-06-12' }),
    });

    const maintenance = await readJson(
      await fetch(`${base}/obras/${obraId}/maintenances`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ title: 'Reparo hidráulico', performedAt: '2026-06-15', responsible: 'Equipe Manutenção' }),
      }),
    );
    assert(maintenance.status === 201, `manutencao (${maintenance.status})`);

    const summary = await readJson(await fetch(`${base}/obras/${obraId}/summary`, { headers: auth }));
    assert(summary.status === 200, `resumo (${summary.status})`);
    const fin = (summary.body.financial as Record<string, unknown>);
    assert(fin.planned === 100000 && fin.realized === 40000 && fin.variance === 60000, 'resumo financeiro orcado vs realizado');
    assert((summary.body.costSummary as Record<string, unknown>).total === 40000, 'resumo de custos');
    assert(Array.isArray(summary.body.nextMilestones), 'proximos marcos');
    assert((summary.body.physical as Record<string, unknown>).total as number >= 12, 'progresso fisico');

    const statusUpdate = await readJson(
      await fetch(`${base}/obras/${obraId}`, { method: 'PATCH', headers, body: JSON.stringify({ status: 'EXECUCAO' }) }),
    );
    assert((statusUpdate.body.obra as Record<string, unknown>).status === 'EXECUCAO', 'atualizar status da obra');
    const statusAudit = await prisma.auditLog.findFirst({ where: { action: 'obra.status.changed', entityId: obraId } });
    assert(statusAudit, 'audit de mudanca de status');

    const badContract = await fetch(`${base}/obras`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ name: 'Obra Invalida', contractId: '00000000-0000-0000-0000-000000000000' }),
    });
    assert(badContract.status === 400, `contrato inexistente deve 400 (${badContract.status})`);

    const register = await readJson(
      await fetch(`${base}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ companyName: `Empresa Obra ${stamp}`, name: 'Admin Obra', email: `adminobra_${stamp}@x.local`, password: 'senha123' }),
      }),
    );
    const otherHeaders = { Authorization: `Bearer ${register.body.accessToken as string}`, 'Content-Type': 'application/json' };

    const crossTenantGet = await fetch(`${base}/obras/${obraId}`, { headers: otherHeaders });
    assert(crossTenantGet.status === 404, `cross-tenant get deve 404 (${crossTenantGet.status})`);

    const crossTenantContract = await fetch(`${base}/obras`, {
      method: 'POST',
      headers: otherHeaders,
      body: JSON.stringify({ name: 'Obra Cross', contractId: contract!.id }),
    });
    assert(crossTenantContract.status === 400, `vincular contrato de outra empresa deve 400 (${crossTenantContract.status})`);

    const disposable = await readJson(
      await fetch(`${base}/obras`, { method: 'POST', headers, body: JSON.stringify({ name: 'Obra Descartavel' }) }),
    );
    const disposableId = (disposable.body.obra as Record<string, unknown>).id as string;
    const dispVistoria = await readJson(
      await fetch(`${base}/obras/${disposableId}/vistorias`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          tipo: 'INICIAL',
          description: 'Vistoria descartavel',
          photos: [{ filename: `${stamp}-d.jpg`, path: 'uploads/demo/d.jpg' }],
        }),
      }),
    );
    const dispVistoriaId = (dispVistoria.body.vistoria as Record<string, unknown>).id as string;
    const uploadsBefore = await prisma.upload.count({ where: { entityType: 'obra_vistoria', entityId: dispVistoriaId } });
    assert(uploadsBefore === 1, 'upload da vistoria criado');
    const del = await fetch(`${base}/obras/${disposableId}`, { method: 'DELETE', headers: auth });
    assert(del.status === 204, `deletar obra (${del.status})`);
    const uploadsAfter = await prisma.upload.count({ where: { entityType: 'obra_vistoria', entityId: dispVistoriaId } });
    assert(uploadsAfter === 0, 'uploads removidos no delete da obra (sem orfaos)');

    console.log('SMOKE OBRAS: OK — cálculos e gestão de obras validados.');
  } finally {
    server.close();
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
