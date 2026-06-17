import { Request, Response } from 'express';
import * as service from './templates.service';

export async function listController(req: Request, res: Response) {
  const templates = await service.listTemplates(req.companyId!);
  res.json({ templates });
}

export async function getController(req: Request, res: Response) {
  const template = await service.getTemplate(req.companyId!, req.params.id);
  res.json({ template });
}
