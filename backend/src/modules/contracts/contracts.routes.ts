import { UserRole } from '@prisma/client';
import { Router } from 'express';
import { requireAuth } from '../../middlewares/auth';
import { requireRole } from '../../middlewares/requireRole';
import { tenantGuard } from '../../middlewares/tenant';
import { validate } from '../../middlewares/validate';
import { asyncHandler } from '../../utils/asyncHandler';
import {
  addendumController,
  alertsController,
  createController,
  getController,
  listController,
  listManagerController,
  renewController,
  terminateController,
} from './contracts.controller';
import {
  addendumSchema,
  alertsQuerySchema,
  createContractSchema,
  listContractsQuerySchema,
  managerQuerySchema,
  renewSchema,
  terminateSchema,
} from './contracts.schema';

export const contractsRouter = Router();

contractsRouter.use(requireAuth, tenantGuard);

contractsRouter.get('/', validate(listContractsQuerySchema, 'query'), asyncHandler(listController));
contractsRouter.post(
  '/',
  requireRole(UserRole.ADMIN, UserRole.GESTOR),
  validate(createContractSchema),
  asyncHandler(createController),
);
contractsRouter.get('/manager', validate(managerQuerySchema, 'query'), asyncHandler(listManagerController));
contractsRouter.get('/manager/alerts', validate(alertsQuerySchema, 'query'), asyncHandler(alertsController));
contractsRouter.get('/:id', asyncHandler(getController));
contractsRouter.post(
  '/:id/renew',
  requireRole(UserRole.ADMIN, UserRole.GESTOR),
  validate(renewSchema),
  asyncHandler(renewController),
);
contractsRouter.post(
  '/:id/terminate',
  requireRole(UserRole.ADMIN, UserRole.GESTOR),
  validate(terminateSchema),
  asyncHandler(terminateController),
);
contractsRouter.post(
  '/:id/addendum',
  requireRole(UserRole.ADMIN, UserRole.GESTOR),
  validate(addendumSchema),
  asyncHandler(addendumController),
);
