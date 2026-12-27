import { Router } from 'express';
import { authenticate } from '../../middlewares/authenticate';
import { authLimiter } from '../../middlewares/rateLimit';
import { validate } from '../../middlewares/validate';
import * as controller from './auth.controller';
import { changePasswordSchema, loginSchema } from './auth.schema';

export const authRouter = Router();

authRouter.post('/login', authLimiter, validate({ body: loginSchema }), controller.login);
authRouter.post('/refresh', controller.refresh);
authRouter.post('/logout', authenticate, controller.logout);
authRouter.post('/change-password', authenticate, validate({ body: changePasswordSchema }), controller.changePassword);
authRouter.get('/me', authenticate, controller.me);
