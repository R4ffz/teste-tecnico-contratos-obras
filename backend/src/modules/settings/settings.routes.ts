import { UserRole } from '@prisma/client';
import { Router } from 'express';
import { requireAuth } from '../../middlewares/auth';
import { requireRole } from '../../middlewares/requireRole';
import { tenantGuard } from '../../middlewares/tenant';
import { validate } from '../../middlewares/validate';
import { asyncHandler } from '../../utils/asyncHandler';
import { getController, updateController } from './settings.controller';
import { updateSettingsSchema } from './settings.schema';

export const settingsRouter = Router();

settingsRouter.use(requireAuth, tenantGuard);

settingsRouter.get('/', asyncHandler(getController));
settingsRouter.patch('/', requireRole(UserRole.ADMIN), validate(updateSettingsSchema), asyncHandler(updateController));
