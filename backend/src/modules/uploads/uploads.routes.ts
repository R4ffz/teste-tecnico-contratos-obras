import { UserRole } from '@prisma/client';
import { Router } from 'express';
import { requireAuth } from '../../middlewares/auth';
import { requireRole } from '../../middlewares/requireRole';
import { tenantGuard } from '../../middlewares/tenant';
import { validate } from '../../middlewares/validate';
import { asyncHandler } from '../../utils/asyncHandler';
import {
  attachController,
  deleteController,
  downloadController,
  listController,
} from './uploads.controller';
import { upload } from './uploads.multer';
import { attachUploadSchema, listUploadsQuerySchema } from './uploads.schema';

export const uploadsRouter = Router();

uploadsRouter.use(requireAuth, tenantGuard);

uploadsRouter.post(
  '/',
  upload.single('file'),
  validate(attachUploadSchema),
  asyncHandler(attachController),
);
uploadsRouter.get('/', validate(listUploadsQuerySchema, 'query'), asyncHandler(listController));
uploadsRouter.get('/:id/download', asyncHandler(downloadController));
uploadsRouter.delete('/:id', requireRole(UserRole.ADMIN, UserRole.GESTOR), asyncHandler(deleteController));
