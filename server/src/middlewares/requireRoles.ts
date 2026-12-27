import type { RequestHandler } from 'express';
import type { Role } from '@prisma/client';
import { AppError } from '../utils/AppError';

export const requireRoles =
  (...roles: Role[]): RequestHandler =>
  (req, _res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(new AppError(403, 'FORBIDDEN', 'You do not have access to this resource.'));
    }
    next();
  };
