import { UserRole } from '@prisma/client';
import { Router } from 'express';
import { requireAuth } from '../../middlewares/auth';
import { requireRole } from '../../middlewares/requireRole';
import { tenantGuard } from '../../middlewares/tenant';
import { validate } from '../../middlewares/validate';
import { asyncHandler } from '../../utils/asyncHandler';
import {
  createController,
  deleteController,
  emitController,
  getController,
  listController,
  statusController,
  updateController,
} from './purchase-orders.controller';
import {
  changeStatusSchema,
  createPurchaseOrderSchema,
  listPurchaseOrderQuerySchema,
  updatePurchaseOrderSchema,
} from './purchase-orders.schema';

export const purchaseOrdersRouter = Router();

const manage = requireRole(UserRole.ADMIN, UserRole.GESTOR);

purchaseOrdersRouter.use(requireAuth, tenantGuard);

purchaseOrdersRouter.get('/', validate(listPurchaseOrderQuerySchema, 'query'), asyncHandler(listController));
purchaseOrdersRouter.post('/', manage, validate(createPurchaseOrderSchema), asyncHandler(createController));
purchaseOrdersRouter.get('/:id', asyncHandler(getController));
purchaseOrdersRouter.patch('/:id', manage, validate(updatePurchaseOrderSchema), asyncHandler(updateController));
purchaseOrdersRouter.post('/:id/emit', manage, asyncHandler(emitController));
purchaseOrdersRouter.post('/:id/status', manage, validate(changeStatusSchema), asyncHandler(statusController));
purchaseOrdersRouter.delete('/:id', manage, asyncHandler(deleteController));
