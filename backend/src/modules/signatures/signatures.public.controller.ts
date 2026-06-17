import { Request, Response } from 'express';
import * as service from './signatures.service';

export async function getPublicController(req: Request, res: Response) {
  const data = await service.getPublicByToken(req.params.token);
  res.json(data);
}

export async function signPublicController(req: Request, res: Response) {
  const data = await service.signByToken(req.params.token, req.body);
  res.json(data);
}
