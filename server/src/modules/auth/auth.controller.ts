import type { CookieOptions, Response } from 'express';
import { env } from '../../config/env';
import { asyncHandler } from '../../utils/asyncHandler';
import { ok } from '../../utils/response';
import * as auth from './auth.service';

const cookieOptions: CookieOptions = {
  httpOnly: true,
  sameSite: 'lax',
  secure: env.NODE_ENV === 'production',
  path: '/api/v1/auth',
};

const sendSession = (res: Response, { refreshToken, ...data }: Awaited<ReturnType<typeof auth.login>>) => {
  res.cookie('refreshToken', refreshToken, { ...cookieOptions, maxAge: 7 * 24 * 60 * 60 * 1000 });
  return ok(res, data);
};

export const login = asyncHandler(async (req, res) =>
  sendSession(res, await auth.login(req.body.email, req.body.password)),
);

export const refresh = asyncHandler(async (req, res) =>
  sendSession(res, await auth.refresh(req.cookies?.refreshToken)),
);

export const logout = asyncHandler(async (req, res) => {
  await auth.logout(req.user!.id);
  res.clearCookie('refreshToken', cookieOptions);
  return ok(res, null);
});

export const changePassword = asyncHandler(async (req, res) =>
  sendSession(res, await auth.changePassword(req.user!.id, req.body.currentPassword, req.body.newPassword)),
);

export const me = asyncHandler(async (req, res) => ok(res, await auth.me(req.user!.id)));
