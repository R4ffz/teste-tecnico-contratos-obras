import { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';
import {
  ContractsReportInput,
  CustosReportInput,
  ObrasReportInput,
  PurchaseOrdersReportInput,
} from './reports.schema';

type Report = { headers: string[]; rows: unknown[][]; items: Record<string, unknown>[] };

function periodFilter(from?: Date, to?: Date): Prisma.DateTimeFilter | undefined {
  if (!from && !to) return undefined;
  const filter: Prisma.DateTimeFilter = {};
  if (from) filter.gte = from;
  if (to) filter.lte = to;
  return filter;
}

function build(headers: string[], items: Record<string, unknown>[]): Report {
  return { headers, items, rows: items.map((item) => Object.values(item)) };
}

export async function contractsReport(companyId: string, filters: ContractsReportInput): Promise<Report> {
  const where: Prisma.ContractWhereInput = { companyId };
  if (filters.status) where.status = filters.status;
  if (filters.type) where.type = filters.type;
  if (filters.contractId) where.id = filters.contractId;
  const createdAt = periodFilter(filters.from, filters.to);
  if (createdAt) where.createdAt = createdAt;

  const contracts = await prisma.contract.findMany({ where, orderBy: { createdAt: 'desc' } });
  const items = contracts.map((c) => ({
    id: c.id,
    titulo: c.title,
    tipo: c.type,
    status: c.status,
    parteRelacionada: c.counterpartyName,
    valor: Number(c.value ?? 0),
    tipoValor: c.valueType,
    inicio: c.startDate,
    encerramento: c.endDate,
    assinadoEm: c.signedAt,
  }));
  return build(
    ['ID', 'Título', 'Tipo', 'Status', 'Parte Relacionada', 'Valor', 'Tipo Valor', 'Início', 'Encerramento', 'Assinado em'],
    items,
  );
}

export async function obrasReport(companyId: string, filters: ObrasReportInput): Promise<Report> {
  const where: Prisma.ObraWhereInput = { companyId };
  if (filters.status) where.status = filters.status;
  if (filters.contractId) where.contractId = filters.contractId;
  const createdAt = periodFilter(filters.from, filters.to);
  if (createdAt) where.createdAt = createdAt;

  const obras = await prisma.obra.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    include: { custos: { select: { amount: true } }, contract: { select: { title: true } } },
  });
  const items = obras.map((o) => {
    const realized = o.custos.reduce((sum, custo) => sum + Number(custo.amount), 0);
    return {
      id: o.id,
      nome: o.name,
      status: o.status,
      contrato: o.contract?.title ?? '',
      orcamentoPrevisto: Number(o.budgetPlanned ?? 0),
      realizado: Math.round(realized * 100) / 100,
      inicio: o.startDate,
      encerramento: o.endDate,
    };
  });
  return build(
    ['ID', 'Nome', 'Status', 'Contrato', 'Orçamento Previsto', 'Realizado', 'Início', 'Encerramento'],
    items,
  );
}

export async function custosReport(companyId: string, filters: CustosReportInput): Promise<Report> {
  const where: Prisma.ObraCustoWhereInput = { obra: { companyId } };
  if (filters.obraId) where.obraId = filters.obraId;
  if (filters.categoria) where.categoria = filters.categoria;
  const date = periodFilter(filters.from, filters.to);
  if (date) where.date = date;

  const custos = await prisma.obraCusto.findMany({
    where,
    orderBy: { date: 'desc' },
    include: { obra: { select: { name: true } } },
  });
  const items = custos.map((c) => ({
    id: c.id,
    obra: c.obra.name,
    categoria: c.categoria,
    descricao: c.description,
    valor: Number(c.amount),
    data: c.date,
    fornecedor: c.supplierName ?? '',
  }));
  return build(['ID', 'Obra', 'Categoria', 'Descrição', 'Valor', 'Data', 'Fornecedor'], items);
}

export async function purchaseOrdersReport(
  companyId: string,
  filters: PurchaseOrdersReportInput,
): Promise<Report> {
  const where: Prisma.PurchaseOrderWhereInput = { companyId };
  if (filters.status) where.status = filters.status;
  if (filters.obraId) where.obraId = filters.obraId;
  const createdAt = periodFilter(filters.from, filters.to);
  if (createdAt) where.createdAt = createdAt;

  const orders = await prisma.purchaseOrder.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    include: { obra: { select: { name: true } } },
  });
  const items = orders.map((po) => ({
    numero: po.number,
    obra: po.obra.name,
    status: po.status,
    cnpjPagador: po.cnpjPagador,
    total: Number(po.total),
    emitidaEm: po.issuedAt,
    criadaEm: po.createdAt,
  }));
  return build(
    ['Número', 'Obra', 'Status', 'CNPJ Pagador', 'Total', 'Emitida em', 'Criada em'],
    items,
  );
}
