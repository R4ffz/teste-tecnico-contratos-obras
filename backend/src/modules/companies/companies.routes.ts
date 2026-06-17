import { UserRole } from '@prisma/client';
import { Router } from 'express';
import { requireAuth } from '../../middlewares/auth';
import { requireRole } from '../../middlewares/requireRole';
import { tenantGuard } from '../../middlewares/tenant';
import { validate } from '../../middlewares/validate';
import { asyncHandler } from '../../utils/asyncHandler';
import { getCompanyController, updateCompanyController } from './companies.controller';
import { updateCompanySchema } from './companies.schema';

export const companiesRouter = Router();

companiesRouter.use(requireAuth, tenantGuard);

companiesRouter.get('/me', asyncHandler(getCompanyController));
companiesRouter.patch(
  '/me',
  requireRole(UserRole.ADMIN),
  validate(updateCompanySchema),
  asyncHandler(updateCompanyController),
);
