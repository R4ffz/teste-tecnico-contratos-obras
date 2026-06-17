import {
  ContractStatus,
  ContractType,
  CustoCategoria,
  ObraStatus,
  Prisma,
  PurchaseOrderStatus,
} from '@prisma/client';
import { prisma } from '../../config/prisma';
import { recordAudit } from '../../lib/audit';
import { AppError } from '../../utils/AppError';
import { UpdateSettingsInput } from './settings.schema';

export type CompanySettings = {
  payerCnpjs: string[];
  contractExpiryAlertDays: number;
  signatureValidityHours: number;
};

const DEFAULTS: CompanySettings = {
  payerCnpjs: [],
  contractExpiryAlertDays: 30,
  signatureValidityHours: 72,
};

export function readSettings(raw: Prisma.JsonValue | null | undefined): CompanySettings {
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    const obj = raw as Record<string, unknown>;
    return {
      payerCnpjs: Array.isArray(obj.payerCnpjs) ? (obj.payerCnpjs as string[]) : DEFAULTS.payerCnpjs,
      contractExpiryAlertDays:
        typeof obj.contractExpiryAlertDays === 'number'
          ? obj.contractExpiryAlertDays
          : DEFAULTS.contractExpiryAlertDays,
      signatureValidityHours:
        typeof obj.signatureValidityHours === 'number'
          ? obj.signatureValidityHours
          : DEFAULTS.signatureValidityHours,
    };
  }
  return { ...DEFAULTS };
}

export async function getSettings(companyId: string) {
  const company = await prisma.company.findUnique({
    where: { id: companyId },
    select: { cnpj: true, settings: true },
  });
  if (!company) throw new AppError(404, 'Empresa não encontrada');

  const params = readSettings(company.settings);
  if (company.cnpj && !params.payerCnpjs.includes(company.cnpj)) {
    params.payerCnpjs = [company.cnpj, ...params.payerCnpjs];
  }

  return {
    reference: {
      contractTypes: Object.values(ContractType),
      contractStatuses: Object.values(ContractStatus),
      costCategories: Object.values(CustoCategoria),
      obraStatuses: Object.values(ObraStatus),
      purchaseOrderStatuses: Object.values(PurchaseOrderStatus),
    },
    params,
  };
}

export async function updateSettings(
  companyId: string,
  actorId: string,
  input: UpdateSettingsInput,
) {
  const company = await prisma.company.findUnique({
    where: { id: companyId },
    select: { settings: true },
  });
  if (!company) throw new AppError(404, 'Empresa não encontrada');

  const next = { ...readSettings(company.settings), ...input };
  await prisma.company.update({
    where: { id: companyId },
    data: { settings: next as Prisma.InputJsonValue },
  });

  await recordAudit({
    companyId,
    userId: actorId,
    action: 'settings.updated',
    entityType: 'company',
    entityId: companyId,
    payload: input as Prisma.InputJsonValue,
  });

  return next;
}
