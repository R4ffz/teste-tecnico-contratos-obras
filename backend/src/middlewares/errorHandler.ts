import { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../utils/AppError';

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({ error: err.message, details: err.details });
  }

  if (err instanceof ZodError) {
    return res.status(400).json({ error: 'Validação falhou', details: err.flatten() });
  }

  if (err && typeof err === 'object' && (err as { name?: string }).name === 'MulterError') {
    return res.status(400).json({ error: 'Upload inválido', details: (err as { message?: string }).message });
  }

  console.error(err);
  return res.status(500).json({ error: 'Erro interno do servidor' });
}
