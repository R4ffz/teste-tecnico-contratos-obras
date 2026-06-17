import { Router } from 'express';
import { requireAuth } from '../../middlewares/auth';
import { tenantGuard } from '../../middlewares/tenant';
import { validate } from '../../middlewares/validate';
import { asyncHandler } from '../../utils/asyncHandler';
import {
  contractsController,
  custosController,
  obrasController,
  purchaseOrdersController,
} from './reports.controller';
import {
  contractsReportSchema,
  custosReportSchema,
  obrasReportSchema,
  purchaseOrdersReportSchema,
} from './reports.schema';

export const reportsRouter = Router();

reportsRouter.use(requireAuth, tenantGuard);

reportsRouter.get('/contracts', validate(contractsReportSchema, 'query'), asyncHandler(contractsController));
reportsRouter.get('/obras', validate(obrasReportSchema, 'query'), asyncHandler(obrasController));
reportsRouter.get('/custos', validate(custosReportSchema, 'query'), asyncHandler(custosController));
reportsRouter.get('/purchase-orders', validate(purchaseOrdersReportSchema, 'query'), asyncHandler(purchaseOrdersController));
