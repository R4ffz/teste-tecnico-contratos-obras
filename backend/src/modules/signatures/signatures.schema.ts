import { SignatureStatus } from '@prisma/client';
import { z } from 'zod';

export const listSignaturesQuerySchema = z.object({
  status: z.nativeEnum(SignatureStatus).optional(),
  contractId: z.string().uuid().optional(),
});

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
export type ListSignaturesQueryInput = z.infer<typeof listSignaturesQuerySchema>;
