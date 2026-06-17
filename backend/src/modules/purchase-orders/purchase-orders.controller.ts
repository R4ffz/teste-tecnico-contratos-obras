import { Request, Response } from 'express';
import { ListPurchaseOrderQueryInput } from './purchase-orders.schema';
import * as service from './purchase-orders.service';

export async function listController(req: Request, res: Response) {
  const purchaseOrders = await service.listPurchaseOrders(
    req.companyId!,
    req.query as unknown as ListPurchaseOrderQueryInput,
  );
  res.json({ purchaseOrders });
}

export async function createController(req: Request, res: Response) {
  const purchaseOrder = await service.createPurchaseOrder(req.companyId!, req.user!.id, req.body);
  res.status(201).json({ purchaseOrder });
}

export async function getController(req: Request, res: Response) {
  const purchaseOrder = await service.getPurchaseOrder(req.companyId!, req.params.id);
  res.json({ purchaseOrder });
}

export async function updateController(req: Request, res: Response) {
  const purchaseOrder = await service.updatePurchaseOrder(
    req.companyId!,
    req.user!.id,
    req.params.id,
    req.body,
  );
  res.json({ purchaseOrder });
}

export async function emitController(req: Request, res: Response) {
  const purchaseOrder = await service.emitPurchaseOrder(req.companyId!, req.user!.id, req.params.id);
  res.json({ purchaseOrder });
}

export async function statusController(req: Request, res: Response) {
  const purchaseOrder = await service.changeStatus(
    req.companyId!,
    req.user!.id,
    req.params.id,
    req.body,
  );
  res.json({ purchaseOrder });
}

export async function deleteController(req: Request, res: Response) {
  await service.deletePurchaseOrder(req.companyId!, req.user!.id, req.params.id);
  res.status(204).send();
}
