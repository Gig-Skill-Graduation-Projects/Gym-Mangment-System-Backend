import { TokenExpiredError } from 'jsonwebtoken';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/AppError';
import { asyncHandler } from '../utils/asyncHandler';
import { verifyAccessToken } from '../utils/tokens';

// BR-02: the only paths open while a password change is pending
const ALLOWED_WHILE_PENDING = ['/api/v1/auth/change-password', '/api/v1/auth/me', '/api/v1/auth/logout'];

export const authenticate = asyncHandler(async (req, _res, next) => {
  const [scheme, token] = req.headers.authorization?.split(' ') ?? [];
  if (scheme !== 'Bearer' || !token) throw new AppError(401, 'TOKEN_MISSING', 'Authentication required.');

  let userId: string;
  try {
    userId = verifyAccessToken(token).sub;
  } catch (err) {
    if (err instanceof TokenExpiredError) throw new AppError(401, 'TOKEN_EXPIRED', 'Access token expired.');
    throw new AppError(401, 'TOKEN_MISSING', 'Invalid access token.');
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, role: true, isActive: true, mustChangePassword: true },
  });
  if (!user?.isActive) throw new AppError(403, 'ACCOUNT_INACTIVE', 'Account is not active.');

  const path = (req.baseUrl + req.path).replace(/\/$/, '');
  if (user.mustChangePassword && !ALLOWED_WHILE_PENDING.includes(path)) {
    throw new AppError(403, 'PASSWORD_CHANGE_REQUIRED', 'Change your temporary password first.');
  }

  req.user = { id: user.id, role: user.role, mustChangePassword: user.mustChangePassword };
  next();
});
