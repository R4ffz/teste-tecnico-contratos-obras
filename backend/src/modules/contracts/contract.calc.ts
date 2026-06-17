import { ContractStatus } from '@prisma/client';

const DAY_MS = 86_400_000;

export const VENCENDO_THRESHOLD_DAYS = 30;

export type Vigencia = { days: number; months: number; expired: boolean };

export type ManagerStatus = 'ATIVO' | 'VENCENDO' | 'ENCERRADO' | 'AGUARDANDO_ASSINATURA';

export function diffDays(target: Date, ref: Date): number {
  const targetDay = Date.UTC(target.getUTCFullYear(), target.getUTCMonth(), target.getUTCDate());
  const refDay = Date.UTC(ref.getUTCFullYear(), ref.getUTCMonth(), ref.getUTCDate());
  return Math.round((targetDay - refDay) / DAY_MS);
}

export function computeVigencia(endDate: Date | null, ref: Date): Vigencia | null {
  if (!endDate) return null;

  const days = diffDays(endDate, ref);
  let months =
    (endDate.getUTCFullYear() - ref.getUTCFullYear()) * 12 +
    (endDate.getUTCMonth() - ref.getUTCMonth());
  if (endDate.getUTCDate() < ref.getUTCDate()) months -= 1;

  return { days, months, expired: days < 0 };
}

export function classifyManagerStatus(
  contract: { status: ContractStatus; endDate: Date | null },
  ref: Date,
  thresholdDays: number = VENCENDO_THRESHOLD_DAYS,
): ManagerStatus {
  if (contract.status === ContractStatus.ENCERRADO) return 'ENCERRADO';
  if (
    contract.status === ContractStatus.RASCUNHO ||
    contract.status === ContractStatus.AGUARDANDO_ASSINATURA
  ) {
    return 'AGUARDANDO_ASSINATURA';
  }

  if (contract.endDate) {
    const days = diffDays(contract.endDate, ref);
    if (days < 0) return 'ENCERRADO';
    if (days <= thresholdDays) return 'VENCENDO';
  }

  return 'ATIVO';
}

export function availableActions(status: ManagerStatus): string[] {
  if (status === 'ENCERRADO') return ['view'];
  if (status === 'AGUARDANDO_ASSINATURA') return ['view', 'terminate'];
  return ['view', 'renew', 'terminate', 'addendum'];
}

export function addMonths(date: Date, months: number): Date {
  const result = new Date(date.getTime());
  result.setMonth(result.getMonth() + months);
  return result;
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * DAY_MS);
}
