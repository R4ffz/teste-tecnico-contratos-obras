import { NextFunction, Request, Response } from 'express';

export function tenantGuard(_req: Request, _res: Response, next: NextFunction) {
  return next();
}
