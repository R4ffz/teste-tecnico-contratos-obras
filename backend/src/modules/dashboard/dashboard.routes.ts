import { Router } from 'express';
import { requireAuth } from '../../middlewares/auth';
import { tenantGuard } from '../../middlewares/tenant';
import { asyncHandler } from '../../utils/asyncHandler';
import { metricsController } from './dashboard.controller';

export const dashboardRouter = Router();

dashboardRouter.use(requireAuth, tenantGuard);

dashboardRouter.get('/metrics', asyncHandler(metricsController));
