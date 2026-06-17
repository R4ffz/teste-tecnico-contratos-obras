import { z } from 'zod';

const signerSchema = z.object({
  name: z.string().min(2),
  email: z.string().email().optional(),
  phone: z.string().min(8).optional(),
});

export const sendSignatureSchema = z.object({
  signers: z.array(signerSchema).min(1).optional(),
});

export const signContractSchema = z.object({
  signerName: z.string().min(2).optional(),
});

export type SendSignatureInput = z.infer<typeof sendSignatureSchema>;
export type SignContractInput = z.infer<typeof signContractSchema>;
