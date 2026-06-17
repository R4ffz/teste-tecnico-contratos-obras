import { UserRole } from '@prisma/client';
import { Router } from 'express';
import { requireAuth } from '../../middlewares/auth';
import { requireRole } from '../../middlewares/requireRole';
import { tenantGuard } from '../../middlewares/tenant';
import { validate } from '../../middlewares/validate';
import { asyncHandler } from '../../utils/asyncHandler';
import {
  addCustoController,
  addMaintenanceController,
  addStepController,
  addVistoriaController,
  createController,
  deleteController,
  deleteCustoController,
  deleteMaintenanceController,
  deleteStepController,
  getController,
  listController,
  listCustosController,
  listMaintenancesController,
  listVistoriasController,
  summaryController,
  updateController,
  updateStepController,
} from './obras.controller';
import {
  createCustoSchema,
  createMaintenanceSchema,
  createObraSchema,
  createStepSchema,
  createVistoriaSchema,
  listObrasQuerySchema,
  updateObraSchema,
  updateStepSchema,
} from './obras.schema';

export const obrasRouter = Router();

const manage = requireRole(UserRole.ADMIN, UserRole.GESTOR);

obrasRouter.use(requireAuth, tenantGuard);

obrasRouter.get('/', validate(listObrasQuerySchema, 'query'), asyncHandler(listController));
obrasRouter.post('/', manage, validate(createObraSchema), asyncHandler(createController));
obrasRouter.get('/:id/summary', asyncHandler(summaryController));
obrasRouter.get('/:id', asyncHandler(getController));
obrasRouter.patch('/:id', manage, validate(updateObraSchema), asyncHandler(updateController));
obrasRouter.delete('/:id', manage, asyncHandler(deleteController));

obrasRouter.post('/:id/steps', manage, validate(createStepSchema), asyncHandler(addStepController));
obrasRouter.patch('/:id/steps/:stepId', manage, validate(updateStepSchema), asyncHandler(updateStepController));
obrasRouter.delete('/:id/steps/:stepId', manage, asyncHandler(deleteStepController));

obrasRouter.post('/:id/vistorias', manage, validate(createVistoriaSchema), asyncHandler(addVistoriaController));
obrasRouter.get('/:id/vistorias', asyncHandler(listVistoriasController));

obrasRouter.post('/:id/custos', manage, validate(createCustoSchema), asyncHandler(addCustoController));
obrasRouter.get('/:id/custos', asyncHandler(listCustosController));
obrasRouter.delete('/:id/custos/:custoId', manage, asyncHandler(deleteCustoController));

obrasRouter.post('/:id/maintenances', manage, validate(createMaintenanceSchema), asyncHandler(addMaintenanceController));
obrasRouter.get('/:id/maintenances', asyncHandler(listMaintenancesController));
obrasRouter.delete('/:id/maintenances/:maintenanceId', manage, asyncHandler(deleteMaintenanceController));
