import { z } from 'zod';

export const updateSettingsSchema = z
  .object({
    payerCnpjs: z.array(z.string().min(1)).optional(),
    contractExpiryAlertDays: z.coerce.number().int().min(1).max(3650).optional(),
    signatureValidityHours: z.coerce.number().int().min(1).max(8760).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, { message: 'Nenhum campo para atualizar' });

export type UpdateSettingsInput = z.infer<typeof updateSettingsSchema>;
