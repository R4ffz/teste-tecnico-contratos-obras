import {
  CustoCategoria,
  ObraStatus,
  ObraStepPhase,
  ObraStepStatus,
  VistoriaTipo,
} from '@prisma/client';
import { z } from 'zod';

const photoSchema = z.object({
  filename: z.string().min(1),
  path: z.string().min(1),
  originalName: z.string().optional(),
  mimeType: z.string().optional(),
  size: z.coerce.number().int().nonnegative().optional(),
});

export const listObrasQuerySchema = z.object({
  status: z.nativeEnum(ObraStatus).optional(),
  contractId: z.string().uuid().optional(),
});

export const createObraSchema = z.object({
  name: z.string().min(2),
  description: z.string().optional(),
  contractId: z.string().uuid().optional(),
  status: z.nativeEnum(ObraStatus).optional(),
  address: z.string().optional(),
  cnpjPagador: z.string().optional(),
  budgetPlanned: z.coerce.number().nonnegative().optional(),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
  seedRoteiro: z.boolean().optional(),
});

export const updateObraSchema = z
  .object({
    name: z.string().min(2).optional(),
    description: z.string().optional(),
    contractId: z.string().uuid().nullable().optional(),
    status: z.nativeEnum(ObraStatus).optional(),
    address: z.string().optional(),
    cnpjPagador: z.string().optional(),
    budgetPlanned: z.coerce.number().nonnegative().optional(),
    startDate: z.coerce.date().optional(),
    endDate: z.coerce.date().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, { message: 'Nenhum campo para atualizar' });

export const createStepSchema = z.object({
  phase: z.nativeEnum(ObraStepPhase),
  title: z.string().min(2),
  description: z.string().optional(),
  order: z.coerce.number().int().optional(),
  dueDate: z.coerce.date().optional(),
});

export const updateStepSchema = z
  .object({
    title: z.string().min(2).optional(),
    description: z.string().optional(),
    phase: z.nativeEnum(ObraStepPhase).optional(),
    status: z.nativeEnum(ObraStepStatus).optional(),
    order: z.coerce.number().int().optional(),
    dueDate: z.coerce.date().nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, { message: 'Nenhum campo para atualizar' });

export const createVistoriaSchema = z.object({
  tipo: z.nativeEnum(VistoriaTipo),
  description: z.string().min(2),
  checklist: z.array(z.object({ item: z.string(), ok: z.boolean(), note: z.string().optional() })).optional(),
  responsible: z.string().optional(),
  conclusion: z.string().optional(),
  notes: z.string().optional(),
  inspectedAt: z.coerce.date().optional(),
  compareToId: z.string().uuid().optional(),
  photos: z.array(photoSchema).optional(),
});

export const createCustoSchema = z.object({
  categoria: z.nativeEnum(CustoCategoria),
  description: z.string().min(2),
  amount: z.coerce.number().positive(),
  date: z.coerce.date(),
  supplierName: z.string().optional(),
  supplierDoc: z.string().optional(),
});

export const createMaintenanceSchema = z.object({
  title: z.string().min(2),
  description: z.string().optional(),
  performedAt: z.coerce.date(),
  responsible: z.string().optional(),
  photos: z.array(photoSchema).optional(),
});

export type ListObrasQueryInput = z.infer<typeof listObrasQuerySchema>;
export type CreateObraInput = z.infer<typeof createObraSchema>;
export type UpdateObraInput = z.infer<typeof updateObraSchema>;
export type CreateStepInput = z.infer<typeof createStepSchema>;
export type UpdateStepInput = z.infer<typeof updateStepSchema>;
export type CreateVistoriaInput = z.infer<typeof createVistoriaSchema>;
export type CreateCustoInput = z.infer<typeof createCustoSchema>;
export type CreateMaintenanceInput = z.infer<typeof createMaintenanceSchema>;
