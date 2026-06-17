import { UserRole } from '@prisma/client';
import { Router } from 'express';
import { requireAuth } from '../../middlewares/auth';
import { requireRole } from '../../middlewares/requireRole';
import { tenantGuard } from '../../middlewares/tenant';
import { validate } from '../../middlewares/validate';
import { asyncHandler } from '../../utils/asyncHandler';
import {
  expireController,
  getController,
  listAllController,
  listController,
  resendController,
  sendBothController,
  sendEmailController,
  sendWhatsAppController,
} from './signatures.controller';
import { listSignaturesQuerySchema, sendSignatureSchema } from './signatures.schema';

export const signaturesRouter = Router();

signaturesRouter.use(requireAuth, tenantGuard);

signaturesRouter.get('/', validate(listSignaturesQuerySchema, 'query'), asyncHandler(listAllController));

signaturesRouter.post(
  '/contracts/:contractId/email',
  requireRole(UserRole.ADMIN, UserRole.GESTOR),
  validate(sendSignatureSchema),
  asyncHandler(sendEmailController),
);
signaturesRouter.post(
  '/contracts/:contractId/whatsapp',
  requireRole(UserRole.ADMIN, UserRole.GESTOR),
  validate(sendSignatureSchema),
  asyncHandler(sendWhatsAppController),
);
signaturesRouter.post(
  '/contracts/:contractId/both',
  requireRole(UserRole.ADMIN, UserRole.GESTOR),
  validate(sendSignatureSchema),
  asyncHandler(sendBothController),
);
signaturesRouter.get('/contracts/:contractId', asyncHandler(listController));
signaturesRouter.post(
  '/expire-overdue',
  requireRole(UserRole.ADMIN, UserRole.GESTOR),
  asyncHandler(expireController),
);
signaturesRouter.post(
  '/:id/resend',
  requireRole(UserRole.ADMIN, UserRole.GESTOR),
  asyncHandler(resendController),
);
signaturesRouter.get('/:id', asyncHandler(getController));
