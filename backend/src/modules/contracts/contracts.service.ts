import {
  Contract,
  ContractOrigin,
  ContractStatus,
  ContractValueType,
  Prisma,
} from '@prisma/client';
import { prisma } from '../../config/prisma';
import { recordAudit } from '../../lib/audit';
import { AppError } from '../../utils/AppError';
import {
  addDays,
  addMonths,
  availableActions,
  classifyManagerStatus,
  computeVigencia,
  diffDays,
} from './contract.calc';
import {
  AddendumInput,
  CreateContractInput,
  ListContractsQueryInput,
  ManagerQueryInput,
  RenewInput,
  TerminateInput,
} from './contracts.schema';

const ACTIVE_CONTRACT_STATUSES: ContractStatus[] = [
  ContractStatus.ASSINADO,
  ContractStatus.VIGENTE,
  ContractStatus.VENCENDO,
];

function toManagerRow(contract: Contract, ref: Date) {
  const managerStatus = classifyManagerStatus(contract, ref);
  return {
    id: contract.id,
    title: contract.title,
    counterpartyName: contract.counterpartyName,
    type: contract.type,
    value: contract.value,
    valueType: contract.valueType,
    startDate: contract.startDate,
    endDate: contract.endDate,
    status: contract.status,
    managerStatus,
    vigencia: computeVigencia(contract.endDate, ref),
    origin: contract.origin,
    originalContractId: contract.originalContractId,
    actions: availableActions(managerStatus),
  };
}

export async function listManager(
  companyId: string,
  filters: ManagerQueryInput,
  ref: Date = new Date(),
) {
  const where: Prisma.ContractWhereInput = {
    companyId,
    status: { not: ContractStatus.RASCUNHO },
  };

  if (filters.type) where.type = filters.type;
  if (filters.counterparty) {
    where.counterpartyName = { contains: filters.counterparty, mode: 'insensitive' };
  }

  const startDate: Prisma.DateTimeNullableFilter = {};
  if (filters.startFrom) startDate.gte = filters.startFrom;
  if (filters.startTo) startDate.lte = filters.startTo;
  if (Object.keys(startDate).length > 0) where.startDate = startDate;

  let endGte: Date | undefined = filters.endFrom;
  let endLte: Date | undefined = filters.endTo;
  if (filters.expiringInDays) {
    const lower = ref;
    const upper = addDays(ref, filters.expiringInDays);
    endGte = endGte && endGte > lower ? endGte : lower;
    endLte = endLte && endLte < upper ? endLte : upper;
  }
  const endDate: Prisma.DateTimeNullableFilter = {};
  if (endGte) endDate.gte = endGte;
  if (endLte) endDate.lte = endLte;
  if (Object.keys(endDate).length > 0) where.endDate = endDate;

  const contracts = await prisma.contract.findMany({ where, orderBy: { endDate: 'asc' } });
  let rows = contracts.map((contract) => toManagerRow(contract, ref));
  if (filters.status) rows = rows.filter((row) => row.managerStatus === filters.status);

  return { total: rows.length, contracts: rows };
}

export async function getAlerts(companyId: string, days: number, ref: Date = new Date()) {
  const contracts = await prisma.contract.findMany({
    where: {
      companyId,
      status: { in: [ContractStatus.ASSINADO, ContractStatus.VIGENTE, ContractStatus.VENCENDO] },
      endDate: { not: null, lte: addDays(ref, days) },
    },
    orderBy: { endDate: 'asc' },
  });

  const alerts = contracts.map((contract) => {
    const daysRemaining = diffDays(contract.endDate as Date, ref);
    return {
      contractId: contract.id,
      title: contract.title,
      counterpartyName: contract.counterpartyName,
      endDate: contract.endDate,
      daysRemaining,
      level: daysRemaining < 0 ? 'VENCIDO' : 'VENCENDO',
    };
  });

  return { thresholdDays: days, generatedAt: ref.toISOString(), total: alerts.length, alerts };
}

export async function getContract(companyId: string, id: string, ref: Date = new Date()) {
  const contract = await prisma.contract.findFirst({
    where: { id, companyId },
    include: {
      template: { select: { id: true, name: true } },
      originalContract: { select: { id: true, title: true, origin: true } },
      derivedContracts: { select: { id: true, origin: true, status: true, createdAt: true } },
    },
  });
  if (!contract) throw new AppError(404, 'Contrato não encontrado');

  const managerStatus = classifyManagerStatus(contract, ref);
  return {
    ...contract,
    managerStatus,
    vigencia: computeVigencia(contract.endDate, ref),
    actions: availableActions(managerStatus),
  };
}

function copyableFieldValues(value: Prisma.JsonValue | null): Record<string, unknown> {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return {};
}

export async function listContracts(
  companyId: string,
  filters: ListContractsQueryInput,
  ref: Date = new Date(),
) {
  const where: Prisma.ContractWhereInput = { companyId };
  if (filters.status) where.status = filters.status;
  if (filters.type) where.type = filters.type;
  if (filters.q) {
    where.OR = [
      { title: { contains: filters.q, mode: 'insensitive' } },
      { counterpartyName: { contains: filters.q, mode: 'insensitive' } },
    ];
  }

  const page = filters.page ?? 1;
  const pageSize = filters.pageSize ?? 10;

  const [total, contracts] = await Promise.all([
    prisma.contract.count({ where }),
    prisma.contract.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);

  return { total, page, pageSize, items: contracts.map((contract) => toManagerRow(contract, ref)) };
}

export async function createContract(
  companyId: string,
  actorId: string,
  input: CreateContractInput,
) {
  if (input.templateId) {
    const template = await prisma.contractTemplate.findFirst({
      where: { id: input.templateId, companyId },
      select: { id: true },
    });
    if (!template) throw new AppError(400, 'Template inválido para esta empresa');
  }

  const contract = await prisma.contract.create({
    data: {
      companyId,
      createdById: actorId,
      templateId: input.templateId,
      title: input.title,
      type: input.type,
      status: ContractStatus.RASCUNHO,
      counterpartyName: input.counterpartyName,
      counterpartyDoc: input.counterpartyDoc,
      counterpartyEmail: input.counterpartyEmail,
      counterpartyPhone: input.counterpartyPhone,
      value: input.value,
      valueType: input.valueType ?? ContractValueType.TOTAL,
      startDate: input.startDate,
      endDate: input.endDate,
      fieldValues: input.fieldValues as Prisma.InputJsonValue,
    },
  });

  await recordAudit({
    companyId,
    userId: actorId,
    action: 'contract.created',
    entityType: 'contract',
    entityId: contract.id,
    payload: { title: contract.title, templateId: input.templateId ?? null },
  });

  return contract;
}

export async function renew(
  companyId: string,
  actorId: string,
  id: string,
  input: RenewInput,
  ref: Date = new Date(),
) {
  const original = await prisma.contract.findFirst({ where: { id, companyId } });
  if (!original) throw new AppError(404, 'Contrato não encontrado');
  if (!ACTIVE_CONTRACT_STATUSES.includes(original.status)) {
    throw new AppError(409, 'Contrato não pode ser renovado neste status');
  }

  const startDate = input.startDate ?? original.endDate ?? ref;
  const endDate = input.endDate ?? addMonths(startDate, input.months ?? 12);

  const renewal = await prisma.$transaction(async (tx) => {
    const closed = await tx.contract.updateMany({
      where: { id: original.id, companyId, status: { not: ContractStatus.ENCERRADO } },
      data: { status: ContractStatus.ENCERRADO, terminatedAt: ref, terminationReason: 'Renovado' },
    });
    if (closed.count !== 1) throw new AppError(409, 'Contrato já encerrado');

    return tx.contract.create({
      data: {
        companyId,
        templateId: original.templateId,
        createdById: actorId,
        title: original.title,
        type: original.type,
        status: ContractStatus.VIGENTE,
        counterpartyName: original.counterpartyName,
        counterpartyDoc: original.counterpartyDoc,
        counterpartyEmail: original.counterpartyEmail,
        counterpartyPhone: original.counterpartyPhone,
        value: original.value,
        valueType: original.valueType,
        startDate,
        endDate,
        signedAt: ref,
        origin: ContractOrigin.RENOVACAO,
        originalContractId: original.id,
        fieldValues: copyableFieldValues(original.fieldValues) as Prisma.InputJsonValue,
      },
    });
  });

  await recordAudit({
    companyId,
    userId: actorId,
    action: 'contract.renewed',
    entityType: 'contract',
    entityId: original.id,
    payload: { renewalContractId: renewal.id },
  });
  await recordAudit({
    companyId,
    userId: actorId,
    action: 'contract.created',
    entityType: 'contract',
    entityId: renewal.id,
    payload: { origin: ContractOrigin.RENOVACAO, originalContractId: original.id },
  });

  return { original: { id: original.id, status: ContractStatus.ENCERRADO }, renewal };
}

export async function terminate(
  companyId: string,
  actorId: string,
  id: string,
  input: TerminateInput,
  ref: Date = new Date(),
) {
  const contract = await prisma.contract.findFirst({ where: { id, companyId } });
  if (!contract) throw new AppError(404, 'Contrato não encontrado');
  if (contract.status === ContractStatus.ENCERRADO) {
    throw new AppError(409, 'Contrato já encerrado');
  }

  const updated = await prisma.contract.update({
    where: { id: contract.id },
    data: {
      status: ContractStatus.ENCERRADO,
      terminatedAt: ref,
      terminationReason: input.reason,
    },
  });

  await recordAudit({
    companyId,
    userId: actorId,
    action: 'contract.terminated',
    entityType: 'contract',
    entityId: id,
    payload: { reason: input.reason, terminatedAt: ref.toISOString() },
  });

  return updated;
}

export async function addendum(companyId: string, actorId: string, id: string, input: AddendumInput) {
  const original = await prisma.contract.findFirst({ where: { id, companyId } });
  if (!original) throw new AppError(404, 'Contrato não encontrado');
  if (!ACTIVE_CONTRACT_STATUSES.includes(original.status)) {
    throw new AppError(409, 'Aditivo permitido apenas para contratos ativos/vigentes');
  }

  const mergedFieldValues = { ...copyableFieldValues(original.fieldValues), ...(input.fieldValues ?? {}) };

  const created = await prisma.contract.create({
    data: {
      companyId,
      templateId: original.templateId,
      createdById: actorId,
      title: input.title ?? `Aditivo - ${original.title}`,
      type: original.type,
      status: ContractStatus.RASCUNHO,
      counterpartyName: original.counterpartyName,
      counterpartyDoc: original.counterpartyDoc,
      counterpartyEmail: original.counterpartyEmail,
      counterpartyPhone: original.counterpartyPhone,
      value: input.value ?? original.value,
      valueType: original.valueType,
      startDate: original.startDate,
      endDate: input.endDate ?? original.endDate,
      origin: ContractOrigin.ADITIVO,
      originalContractId: original.id,
      fieldValues: mergedFieldValues as Prisma.InputJsonValue,
    },
  });

  await recordAudit({
    companyId,
    userId: actorId,
    action: 'contract.addendum.created',
    entityType: 'contract',
    entityId: created.id,
    payload: { originalContractId: original.id, note: input.note ?? null },
  });

  return created;
}
