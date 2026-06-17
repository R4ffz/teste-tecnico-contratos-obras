import { Router } from 'express';
import { requireAuth } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { asyncHandler } from '../../utils/asyncHandler';
import {
  loginController,
  logoutController,
  meController,
  refreshController,
  registerController,
} from './auth.controller';
import { loginSchema, refreshSchema, registerSchema } from './auth.schema';

export const authRouter = Router();

authRouter.post('/register', validate(registerSchema), asyncHandler(registerController));
authRouter.post('/login', validate(loginSchema), asyncHandler(loginController));
authRouter.post('/refresh', validate(refreshSchema), asyncHandler(refreshController));
authRouter.get('/me', requireAuth, asyncHandler(meController));
authRouter.post('/logout', requireAuth, asyncHandler(logoutController));
