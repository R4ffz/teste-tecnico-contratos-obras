import { ContractType } from '@prisma/client';
import { z } from 'zod';

export const managerQuerySchema = z.object({
  status: z.enum(['ATIVO', 'VENCENDO', 'ENCERRADO', 'AGUARDANDO_ASSINATURA']).optional(),
  type: z.nativeEnum(ContractType).optional(),
  counterparty: z.string().min(1).optional(),
  expiringInDays: z.coerce.number().int().positive().max(3650).optional(),
  startFrom: z.coerce.date().optional(),
  startTo: z.coerce.date().optional(),
  endFrom: z.coerce.date().optional(),
  endTo: z.coerce.date().optional(),
});

export const alertsQuerySchema = z.object({
  days: z.coerce.number().int().positive().max(3650).optional(),
});

export const renewSchema = z.object({
  months: z.coerce.number().int().positive().max(120).optional(),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
});

export const terminateSchema = z.object({
  reason: z.string().min(3),
});

export const addendumSchema = z.object({
  title: z.string().min(3).optional(),
  value: z.coerce.number().nonnegative().optional(),
  endDate: z.coerce.date().optional(),
  fieldValues: z.record(z.unknown()).optional(),
  note: z.string().optional(),
});

export type ManagerQueryInput = z.infer<typeof managerQuerySchema>;
export type AlertsQueryInput = z.infer<typeof alertsQuerySchema>;
export type RenewInput = z.infer<typeof renewSchema>;
export type TerminateInput = z.infer<typeof terminateSchema>;
export type AddendumInput = z.infer<typeof addendumSchema>;
