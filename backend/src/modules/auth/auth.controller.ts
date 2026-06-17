import { Request, Response } from 'express';
import * as authService from './auth.service';

export async function registerController(req: Request, res: Response) {
  const result = await authService.register(req.body);
  res.status(201).json(result);
}

export async function loginController(req: Request, res: Response) {
  const result = await authService.login(req.body);
  res.json(result);
}

export async function refreshController(req: Request, res: Response) {
  const result = await authService.refresh(req.body);
  res.json(result);
}

export async function meController(req: Request, res: Response) {
  const user = await authService.me(req.user!.id);
  res.json({ user });
}

export async function logoutController(_req: Request, res: Response) {
  res.status(204).send();
}
