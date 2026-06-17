import { Router } from 'express';
import { requireAuth } from '../../middlewares/auth';
import { tenantGuard } from '../../middlewares/tenant';
import { asyncHandler } from '../../utils/asyncHandler';
import { getController, listController } from './templates.controller';

export const templatesRouter = Router();

templatesRouter.use(requireAuth, tenantGuard);

templatesRouter.get('/', asyncHandler(listController));
templatesRouter.get('/:id', asyncHandler(getController));
