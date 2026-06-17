import {
  ContractStatus,
  ContractValueType,
  ObraStatus,
  PurchaseOrderStatus,
} from '@prisma/client';
import { prisma } from '../../config/prisma';
import { readSettings } from '../settings/settings.service';

const DAY_MS = 86_400_000;

function money(value: number): number {
  return Math.round(value * 100) / 100;
}

function emptyCounts<T extends string>(keys: T[]): Record<T, number> {
  return Object.fromEntries(keys.map((key) => [key, 0])) as Record<T, number>;
}

function sumCounts(counts: Record<string, number>): number {
  return Object.values(counts).reduce((sum, value) => sum + value, 0);
}

export async function getDashboard(companyId: string, ref: Date = new Date()) {
  const company = await prisma.company.findUnique({
    where: { id: companyId },
    select: { settings: true },
  });
  const alertDays = readSettings(company?.settings).contractExpiryAlertDays;
  const horizon = new Date(ref.getTime() + alertDays * DAY_MS);

  const contractStatusGroups = await prisma.contract.groupBy({
    by: ['status'],
    where: { companyId },
    _count: { _all: true },
  });
  const contractCounts = emptyCounts(Object.values(ContractStatus));
  for (const group of contractStatusGroups) contractCounts[group.status] = group._count._all;

  const valueGroups = await prisma.contract.groupBy({
    by: ['valueType'],
    where: { companyId, status: { notIn: [ContractStatus.RASCUNHO, ContractStatus.ENCERRADO] } },
    _sum: { value: true },
  });
  let valueTotal = 0;
  let valueMensal = 0;
  for (const group of valueGroups) {
    const sum = Number(group._sum.value ?? 0);
    if (group.valueType === ContractValueType.TOTAL) valueTotal = sum;
    else valueMensal = sum;
  }

  const contractsExpiring = await prisma.contract.findMany({
    where: {
      companyId,
      status: { in: [ContractStatus.ASSINADO, ContractStatus.VIGENTE, ContractStatus.VENCENDO] },
      endDate: { not: null, gte: ref, lte: horizon },
    },
    select: { id: true, title: true, counterpartyName: true, endDate: true },
    orderBy: { endDate: 'asc' },
  });

  const obraStatusGroups = await prisma.obra.groupBy({
    by: ['status'],
    where: { companyId },
    _count: { _all: true },
  });
  const obraCounts = emptyCounts(Object.values(ObraStatus));
  for (const group of obraStatusGroups) obraCounts[group.status] = group._count._all;

  const budgetAgg = await prisma.obra.aggregate({
    where: { companyId },
    _sum: { budgetPlanned: true },
  });
  const realizedAgg = await prisma.obraCusto.aggregate({
    where: { obra: { companyId } },
    _sum: { amount: true },
  });
  const budgetPlanned = Number(budgetAgg._sum.budgetPlanned ?? 0);
  const realized = Number(realizedAgg._sum.amount ?? 0);

  const obrasWithBudget = await prisma.obra.findMany({
    where: { companyId, budgetPlanned: { not: null } },
    select: { id: true, name: true, budgetPlanned: true, custos: { select: { amount: true } } },
  });
  const budgetOverruns = obrasWithBudget
    .map((obra) => {
      const obraRealized = obra.custos.reduce((sum, custo) => sum + Number(custo.amount), 0);
      const planned = Number(obra.budgetPlanned);
      return {
        obraId: obra.id,
        name: obra.name,
        budgetPlanned: money(planned),
        realized: money(obraRealized),
        overBy: money(obraRealized - planned),
      };
    })
    .filter((obra) => obra.realized > obra.budgetPlanned);

  const poStatusGroups = await prisma.purchaseOrder.groupBy({
    by: ['status'],
    where: { companyId },
    _count: { _all: true },
    _sum: { total: true },
  });
  const poCounts = emptyCounts(Object.values(PurchaseOrderStatus));
  let poTotal = 0;
  for (const group of poStatusGroups) {
    poCounts[group.status] = group._count._all;
    poTotal += Number(group._sum.total ?? 0);
  }

  const poByObraGroups = await prisma.purchaseOrder.groupBy({
    by: ['obraId'],
    where: { companyId },
    _sum: { total: true },
    _count: { _all: true },
  });
  const obraNames = await prisma.obra.findMany({
    where: { companyId, id: { in: poByObraGroups.map((group) => group.obraId) } },
    select: { id: true, name: true },
  });
  const poByObra = poByObraGroups.map((group) => ({
    obraId: group.obraId,
    name: obraNames.find((obra) => obra.id === group.obraId)?.name ?? null,
    total: money(Number(group._sum.total ?? 0)),
    count: group._count._all,
  }));

  return {
    generatedAt: ref.toISOString(),
    contracts: {
      total: sumCounts(contractCounts),
      byStatus: contractCounts,
      vencendo: contractsExpiring.length,
      valueTotal: money(valueTotal),
      valueMensal: money(valueMensal),
    },
    obras: {
      total: sumCounts(obraCounts),
      byStatus: obraCounts,
      budgetPlanned: money(budgetPlanned),
      realized: money(realized),
      variance: money(budgetPlanned - realized),
    },
    purchaseOrders: {
      total: sumCounts(poCounts),
      byStatus: poCounts,
      grandTotal: money(poTotal),
      byObra: poByObra,
    },
    alerts: { contractsExpiring, budgetOverruns },
  };
}
