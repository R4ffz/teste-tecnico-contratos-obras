import { NextFunction, Request, Response } from 'express';
import { AppError } from '../utils/AppError';

export function tenantGuard(req: Request, _res: Response, next: NextFunction) {
  if (!req.user?.companyId) {
    throw new AppError(401, 'Contexto de empresa ausente');
  }
  req.companyId = req.user.companyId;
  return next();
}
