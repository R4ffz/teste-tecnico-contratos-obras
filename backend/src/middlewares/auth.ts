import { NextFunction, Request, Response } from 'express';

// Stub. A verificação real do JWT (e o populate de req.user) entra na Etapa 3.
export function requireAuth(_req: Request, _res: Response, next: NextFunction) {
  return next();
}
