import {
  ContractStatus,
  ContractType,
  CustoCategoria,
  ObraStatus,
  PurchaseOrderStatus,
} from '@prisma/client';
import { z } from 'zod';

const period = {
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  format: z.enum(['json', 'csv']).optional(),
};

export const contractsReportSchema = z.object({
  ...period,
  status: z.nativeEnum(ContractStatus).optional(),
  type: z.nativeEnum(ContractType).optional(),
  contractId: z.string().uuid().optional(),
});

export const obrasReportSchema = z.object({
  ...period,
  status: z.nativeEnum(ObraStatus).optional(),
  contractId: z.string().uuid().optional(),
});

export const custosReportSchema = z.object({
  ...period,
  obraId: z.string().uuid().optional(),
  categoria: z.nativeEnum(CustoCategoria).optional(),
});

export const purchaseOrdersReportSchema = z.object({
  ...period,
  status: z.nativeEnum(PurchaseOrderStatus).optional(),
  obraId: z.string().uuid().optional(),
});

export type ContractsReportInput = z.infer<typeof contractsReportSchema>;
export type ObrasReportInput = z.infer<typeof obrasReportSchema>;
export type CustosReportInput = z.infer<typeof custosReportSchema>;
export type PurchaseOrdersReportInput = z.infer<typeof purchaseOrdersReportSchema>;
