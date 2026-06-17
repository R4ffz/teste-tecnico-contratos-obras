import { Prisma, PurchaseOrderStatus } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { recordAudit } from '../../lib/audit';
import { AppError } from '../../utils/AppError';
import {
  ChangeStatusInput,
  CreatePurchaseOrderInput,
  ListPurchaseOrderQueryInput,
  UpdatePurchaseOrderInput,
} from './purchase-orders.schema';

const TRANSITIONS: Record<PurchaseOrderStatus, PurchaseOrderStatus[]> = {
  RASCUNHO: [PurchaseOrderStatus.EMITIDA, PurchaseOrderStatus.CANCELADA],
  EMITIDA: [PurchaseOrderStatus.APROVADA, PurchaseOrderStatus.CANCELADA],
  APROVADA: [PurchaseOrderStatus.CONCLUIDA, PurchaseOrderStatus.CANCELADA],
  CONCLUIDA: [],
  CANCELADA: [],
};

type ItemInput = CreatePurchaseOrderInput['items'][number];

function money(value: number): number {
  return Math.round(value * 100) / 100;
}

function computeItems(items: ItemInput[]) {
  return items.map((item) => ({
    description: item.description,
    quantity: item.quantity,
    unit: item.unit ?? 'un',
    unitPrice: item.unitPrice,
    total: money(item.quantity * item.unitPrice),
  }));
}

function totalOf(items: { total: number }[]): number {
  return money(items.reduce((sum, item) => sum + item.total, 0));
}

async function findOrThrow(companyId: string, id: string) {
  const po = await prisma.purchaseOrder.findFirst({ where: { id, companyId } });
  if (!po) throw new AppError(404, 'Ordem de compra não encontrada');
  return po;
}

export async function createPurchaseOrder(
  companyId: string,
  actorId: string,
  input: CreatePurchaseOrderInput,
) {
  const obra = await prisma.obra.findFirst({
    where: { id: input.obraId, companyId },
    select: { id: true },
  });
  if (!obra) throw new AppError(400, 'Obra inválida para esta empresa');

  let cnpjPagador = input.cnpjPagador;
  if (!cnpjPagador) {
    const company = await prisma.company.findUnique({
      where: { id: companyId },
      select: { cnpj: true },
    });
    cnpjPagador = company?.cnpj ?? undefined;
  }
  if (!cnpjPagador) {
    throw new AppError(400, 'CNPJ pagador é obrigatório (informe na O.C. ou cadastre o CNPJ da empresa)');
  }

  const items = computeItems(input.items);
  const total = totalOf(items);

  const po = await prisma.$transaction(async (tx) => {
    const company = await tx.company.update({
      where: { id: companyId },
      data: { poSequence: { increment: 1 } },
      select: { poSequence: true },
    });
    const number = `OC-${String(company.poSequence).padStart(5, '0')}`;

    const created = await tx.purchaseOrder.create({
      data: {
        companyId,
        obraId: input.obraId,
        number,
        cnpjPagador,
        supplierName: input.supplierName,
        supplierDoc: input.supplierDoc,
        items: items as Prisma.InputJsonValue,
        total,
        status: PurchaseOrderStatus.RASCUNHO,
      },
    });

    await tx.auditLog.create({
      data: {
        companyId,
        userId: actorId,
        action: 'purchase_order.created',
        entityType: 'purchase_order',
        entityId: created.id,
        payload: { number, obraId: input.obraId, total },
      },
    });

    return created;
  });

  return po;
}

export function listPurchaseOrders(companyId: string, filters: ListPurchaseOrderQueryInput) {
  return prisma.purchaseOrder.findMany({
    where: {
      companyId,
      ...(filters.obraId ? { obraId: filters.obraId } : {}),
      ...(filters.status ? { status: filters.status } : {}),
    },
    orderBy: { createdAt: 'desc' },
    include: { obra: { select: { id: true, name: true } } },
  });
}

export async function getPurchaseOrder(companyId: string, id: string) {
  const po = await prisma.purchaseOrder.findFirst({
    where: { id, companyId },
    include: { obra: { select: { id: true, name: true } } },
  });
  if (!po) throw new AppError(404, 'Ordem de compra não encontrada');
  return po;
}

export async function updatePurchaseOrder(
  companyId: string,
  actorId: string,
  id: string,
  input: UpdatePurchaseOrderInput,
) {
  const po = await findOrThrow(companyId, id);
  if (po.status !== PurchaseOrderStatus.RASCUNHO) {
    throw new AppError(409, 'Ordem de compra emitida não pode ser editada');
  }

  const items = input.items ? computeItems(input.items) : undefined;
  const total = items ? totalOf(items) : undefined;

  const result = await prisma.purchaseOrder.updateMany({
    where: { id: po.id, companyId, status: PurchaseOrderStatus.RASCUNHO },
    data: {
      cnpjPagador: input.cnpjPagador,
      supplierName: input.supplierName,
      supplierDoc: input.supplierDoc,
      items: items as Prisma.InputJsonValue | undefined,
      total,
    },
  });
  if (result.count !== 1) throw new AppError(409, 'Ordem de compra emitida não pode ser editada');

  await recordAudit({
    companyId,
    userId: actorId,
    action: 'purchase_order.updated',
    entityType: 'purchase_order',
    entityId: id,
  });

  return getPurchaseOrder(companyId, id);
}

export async function emitPurchaseOrder(companyId: string, actorId: string, id: string) {
  const po = await findOrThrow(companyId, id);
  if (po.status !== PurchaseOrderStatus.RASCUNHO) {
    throw new AppError(409, 'Apenas O.C. em rascunho pode ser emitida');
  }

  const result = await prisma.purchaseOrder.updateMany({
    where: { id: po.id, companyId, status: PurchaseOrderStatus.RASCUNHO },
    data: { status: PurchaseOrderStatus.EMITIDA, issuedAt: new Date() },
  });
  if (result.count !== 1) throw new AppError(409, 'Apenas O.C. em rascunho pode ser emitida');

  await recordAudit({
    companyId,
    userId: actorId,
    action: 'purchase_order.emitted',
    entityType: 'purchase_order',
    entityId: id,
    payload: { number: po.number },
  });

  return getPurchaseOrder(companyId, id);
}

export async function changeStatus(
  companyId: string,
  actorId: string,
  id: string,
  input: ChangeStatusInput,
) {
  const po = await findOrThrow(companyId, id);
  const target = input.status as PurchaseOrderStatus;
  if (!TRANSITIONS[po.status].includes(target)) {
    throw new AppError(409, `Transição inválida de ${po.status} para ${target}`);
  }

  const result = await prisma.purchaseOrder.updateMany({
    where: { id: po.id, companyId, status: po.status },
    data: { status: target },
  });
  if (result.count !== 1) throw new AppError(409, 'Conflito de concorrência na transição de status');

  await recordAudit({
    companyId,
    userId: actorId,
    action: 'purchase_order.status.changed',
    entityType: 'purchase_order',
    entityId: id,
    payload: { from: po.status, to: target },
  });

  return getPurchaseOrder(companyId, id);
}

export async function deletePurchaseOrder(companyId: string, actorId: string, id: string) {
  const po = await findOrThrow(companyId, id);
  if (po.status !== PurchaseOrderStatus.RASCUNHO) {
    throw new AppError(409, 'Apenas O.C. em rascunho pode ser excluída; use cancelamento');
  }

  const result = await prisma.purchaseOrder.deleteMany({
    where: { id: po.id, companyId, status: PurchaseOrderStatus.RASCUNHO },
  });
  if (result.count !== 1) throw new AppError(409, 'Apenas O.C. em rascunho pode ser excluída; use cancelamento');

  await recordAudit({
    companyId,
    userId: actorId,
    action: 'purchase_order.deleted',
    entityType: 'purchase_order',
    entityId: id,
  });
}
