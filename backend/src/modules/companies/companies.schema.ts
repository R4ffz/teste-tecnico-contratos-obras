import { z } from 'zod';

export const updateCompanySchema = z
  .object({
    name: z.string().min(2).optional(),
    cnpj: z.string().optional(),
    email: z.string().email().optional(),
    phone: z.string().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, { message: 'Nenhum campo para atualizar' });

export type UpdateCompanyInput = z.infer<typeof updateCompanySchema>;
