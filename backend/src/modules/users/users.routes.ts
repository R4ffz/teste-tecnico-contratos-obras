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
  getController,
  listController,
  updateController,
} from './users.controller';
import { createUserSchema, updateUserSchema } from './users.schema';

export const usersRouter = Router();

usersRouter.use(requireAuth, tenantGuard);

usersRouter.get('/', requireRole(UserRole.ADMIN, UserRole.GESTOR), asyncHandler(listController));
usersRouter.post('/', requireRole(UserRole.ADMIN), validate(createUserSchema), asyncHandler(createController));
usersRouter.get('/:id', requireRole(UserRole.ADMIN, UserRole.GESTOR), asyncHandler(getController));
usersRouter.patch('/:id', requireRole(UserRole.ADMIN), validate(updateUserSchema), asyncHandler(updateController));
usersRouter.delete('/:id', requireRole(UserRole.ADMIN), asyncHandler(deleteController));
