import { Request, Response } from 'express';
import * as service from './dashboard.service';

export async function metricsController(req: Request, res: Response) {
  const metrics = await service.getDashboard(req.companyId!);
  res.json(metrics);
}
