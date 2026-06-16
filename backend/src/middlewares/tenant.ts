import { NextFunction, Request, Response } from 'express';

// Stub. Isolamento multi-tenant (injeta companyId do JWT no contexto) entra na Etapa 3.
export function tenantGuard(_req: Request, _res: Response, next: NextFunction) {
  return next();
}
