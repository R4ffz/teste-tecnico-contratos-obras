import { Router } from 'express';
import { validate } from '../../middlewares/validate';
import { asyncHandler } from '../../utils/asyncHandler';
import { getPublicController, signPublicController } from './signatures.public.controller';
import { signContractSchema } from './signatures.schema';

export const publicSignRouter = Router();

publicSignRouter.get('/:token', asyncHandler(getPublicController));
publicSignRouter.post('/:token', validate(signContractSchema), asyncHandler(signPublicController));
