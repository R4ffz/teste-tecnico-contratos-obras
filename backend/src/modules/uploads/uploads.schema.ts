import { z } from 'zod';

export const UPLOAD_ENTITY_TYPES = [
  'contract',
  'obra',
  'obra_vistoria',
  'obra_maintenance',
  'purchase_order',
] as const;

export const attachUploadSchema = z.object({
  entityType: z.enum(UPLOAD_ENTITY_TYPES),
  entityId: z.string().uuid(),
});

export const listUploadsQuerySchema = z.object({
  entityType: z.enum(UPLOAD_ENTITY_TYPES),
  entityId: z.string().uuid(),
});

export type UploadEntityType = (typeof UPLOAD_ENTITY_TYPES)[number];
export type AttachUploadInput = z.infer<typeof attachUploadSchema>;
export type ListUploadsQueryInput = z.infer<typeof listUploadsQuerySchema>;
