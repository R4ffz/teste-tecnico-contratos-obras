import { PurchaseOrderStatus } from '@prisma/client';
import { z } from 'zod';

const itemSchema = z.object({
  description: z.string().min(1),
  quantity: z.coerce.number().positive(),
  unit: z.string().min(1).optional(),
  unitPrice: z.coerce.number().nonnegative(),
});

export const listPurchaseOrderQuerySchema = z.object({
  obraId: z.string().uuid().optional(),
  status: z.nativeEnum(PurchaseOrderStatus).optional(),
});

export const createPurchaseOrderSchema = z.object({
  obraId: z.string().uuid(),
  cnpjPagador: z.string().min(1).optional(),
  supplierName: z.string().optional(),
  supplierDoc: z.string().optional(),
  items: z.array(itemSchema).min(1),
});

export const updatePurchaseOrderSchema = z
  .object({
    cnpjPagador: z.string().min(1).optional(),
    supplierName: z.string().optional(),
    supplierDoc: z.string().optional(),
    items: z.array(itemSchema).min(1).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, { message: 'Nenhum campo para atualizar' });

export const changeStatusSchema = z.object({
  status: z.enum(['APROVADA', 'CANCELADA', 'CONCLUIDA']),
});

export type ListPurchaseOrderQueryInput = z.infer<typeof listPurchaseOrderQuerySchema>;
export type CreatePurchaseOrderInput = z.infer<typeof createPurchaseOrderSchema>;
export type UpdatePurchaseOrderInput = z.infer<typeof updatePurchaseOrderSchema>;
export type ChangeStatusInput = z.infer<typeof changeStatusSchema>;
