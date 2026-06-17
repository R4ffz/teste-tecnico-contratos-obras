import { Request, Response } from 'express';
import * as service from './settings.service';

export async function getController(req: Request, res: Response) {
  const settings = await service.getSettings(req.companyId!);
  res.json(settings);
}

export async function updateController(req: Request, res: Response) {
  const params = await service.updateSettings(req.companyId!, req.user!.id, req.body);
  res.json({ params });
}
