import { Request, Response } from 'express';
import { ListObrasQueryInput } from './obras.schema';
import * as service from './obras.service';

export async function listController(req: Request, res: Response) {
  const obras = await service.listObras(req.companyId!, req.query as unknown as ListObrasQueryInput);
  res.json({ obras });
}

export async function createController(req: Request, res: Response) {
  const obra = await service.createObra(req.companyId!, req.user!.id, req.body);
  res.status(201).json({ obra });
}

export async function getController(req: Request, res: Response) {
  const obra = await service.getObra(req.companyId!, req.params.id);
  res.json({ obra });
}

export async function summaryController(req: Request, res: Response) {
  const summary = await service.getSummary(req.companyId!, req.params.id);
  res.json(summary);
}

export async function updateController(req: Request, res: Response) {
  const obra = await service.updateObra(req.companyId!, req.user!.id, req.params.id, req.body);
  res.json({ obra });
}

export async function deleteController(req: Request, res: Response) {
  await service.deleteObra(req.companyId!, req.user!.id, req.params.id);
  res.status(204).send();
}

export async function addStepController(req: Request, res: Response) {
  const step = await service.addStep(req.companyId!, req.user!.id, req.params.id, req.body);
  res.status(201).json({ step });
}

export async function updateStepController(req: Request, res: Response) {
  const step = await service.updateStep(
    req.companyId!,
    req.user!.id,
    req.params.id,
    req.params.stepId,
    req.body,
  );
  res.json({ step });
}

export async function deleteStepController(req: Request, res: Response) {
  await service.deleteStep(req.companyId!, req.user!.id, req.params.id, req.params.stepId);
  res.status(204).send();
}

export async function addVistoriaController(req: Request, res: Response) {
  const vistoria = await service.addVistoria(req.companyId!, req.user!.id, req.params.id, req.body);
  res.status(201).json({ vistoria });
}

export async function listVistoriasController(req: Request, res: Response) {
  const vistorias = await service.listVistorias(req.companyId!, req.params.id);
  res.json({ vistorias });
}

export async function addCustoController(req: Request, res: Response) {
  const custo = await service.addCusto(req.companyId!, req.user!.id, req.params.id, req.body);
  res.status(201).json({ custo });
}

export async function listCustosController(req: Request, res: Response) {
  const custos = await service.listCustos(req.companyId!, req.params.id);
  res.json({ custos });
}

export async function deleteCustoController(req: Request, res: Response) {
  await service.deleteCusto(req.companyId!, req.user!.id, req.params.id, req.params.custoId);
  res.status(204).send();
}

export async function addMaintenanceController(req: Request, res: Response) {
  const maintenance = await service.addMaintenance(req.companyId!, req.user!.id, req.params.id, req.body);
  res.status(201).json({ maintenance });
}

export async function listMaintenancesController(req: Request, res: Response) {
  const maintenances = await service.listMaintenances(req.companyId!, req.params.id);
  res.json({ maintenances });
}

export async function deleteMaintenanceController(req: Request, res: Response) {
  await service.deleteMaintenance(
    req.companyId!,
    req.user!.id,
    req.params.id,
    req.params.maintenanceId,
  );
  res.status(204).send();
}
