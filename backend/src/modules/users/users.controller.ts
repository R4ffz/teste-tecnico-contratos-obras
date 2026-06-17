import { Request, Response } from 'express';
import * as usersService from './users.service';

export async function listController(req: Request, res: Response) {
  const users = await usersService.listUsers(req.companyId!);
  res.json({ users });
}

export async function getController(req: Request, res: Response) {
  const user = await usersService.getUser(req.companyId!, req.params.id);
  res.json({ user });
}

export async function createController(req: Request, res: Response) {
  const user = await usersService.createUser(req.companyId!, req.user!.id, req.body);
  res.status(201).json({ user });
}

export async function updateController(req: Request, res: Response) {
  const user = await usersService.updateUser(req.companyId!, req.user!.id, req.params.id, req.body);
  res.json({ user });
}

export async function deleteController(req: Request, res: Response) {
  await usersService.deactivateUser(req.companyId!, req.user!.id, req.params.id);
  res.status(204).send();
}
