import { PrismaClient } from '@prisma/client';
import { env } from './env';

// Singleton do Prisma Client.
// A extension de isolamento multi-tenant (filtro por company_id) é plugada na Etapa 3.
export const prisma = new PrismaClient({
  log: env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
});
