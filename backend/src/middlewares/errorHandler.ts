import { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../utils/AppError';

// Tratamento central de erros. Mantém respostas consistentes em toda a API.
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({ error: err.message, details: err.details });
  }

  if (err instanceof ZodError) {
    return res.status(400).json({ error: 'Validação falhou', details: err.flatten() });
  }

  console.error(err);
  return res.status(500).json({ error: 'Erro interno do servidor' });
}
