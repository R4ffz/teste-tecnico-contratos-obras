import { Request, Response } from 'express';
import { VENCENDO_THRESHOLD_DAYS } from './contract.calc';
import * as service from './contracts.service';
import {
  AlertsQueryInput,
  ListContractsQueryInput,
  ManagerQueryInput,
} from './contracts.schema';

export async function listController(req: Request, res: Response) {
  const result = await service.listContracts(
    req.companyId!,
    req.query as unknown as ListContractsQueryInput,
  );
  res.json(result);
}

export async function createController(req: Request, res: Response) {
  const contract = await service.createContract(req.companyId!, req.user!.id, req.body);
  res.status(201).json({ contract });
}

export async function listManagerController(req: Request, res: Response) {
  const filters = req.query as unknown as ManagerQueryInput;
  const result = await service.listManager(req.companyId!, filters);
  res.json(result);
}

export async function alertsController(req: Request, res: Response) {
  const query = req.query as unknown as AlertsQueryInput;
  const result = await service.getAlerts(req.companyId!, query.days ?? VENCENDO_THRESHOLD_DAYS);
  res.json(result);
}

export async function getController(req: Request, res: Response) {
  const contract = await service.getContract(req.companyId!, req.params.id);
  res.json({ contract });
}

export async function renewController(req: Request, res: Response) {
  const result = await service.renew(req.companyId!, req.user!.id, req.params.id, req.body);
  res.status(201).json(result);
}

export async function terminateController(req: Request, res: Response) {
  const contract = await service.terminate(req.companyId!, req.user!.id, req.params.id, req.body);
  res.json({ contract });
}

export async function addendumController(req: Request, res: Response) {
  const contract = await service.addendum(req.companyId!, req.user!.id, req.params.id, req.body);
  res.status(201).json({ contract });
}
