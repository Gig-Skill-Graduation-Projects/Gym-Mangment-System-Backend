import jwt, { type SignOptions } from 'jsonwebtoken';
import { env } from '../config/env';

export interface AccessPayload { sub: string }
export interface RefreshPayload { sub: string; ver: number }

const sign = (payload: object, secret: string, expiresIn: string) =>
  jwt.sign(payload, secret, { algorithm: 'HS256', expiresIn: expiresIn as SignOptions['expiresIn'] });

export const signAccessToken = (userId: string) =>
  sign({ sub: userId }, env.JWT_ACCESS_SECRET, env.JWT_ACCESS_EXPIRES_IN);

export const signRefreshToken = (userId: string, tokenVersion: number) =>
  sign({ sub: userId, ver: tokenVersion }, env.JWT_REFRESH_SECRET, env.JWT_REFRESH_EXPIRES_IN);

export const verifyAccessToken = (token: string) =>
  jwt.verify(token, env.JWT_ACCESS_SECRET, { algorithms: ['HS256'] }) as AccessPayload;

export const verifyRefreshToken = (token: string) =>
  jwt.verify(token, env.JWT_REFRESH_SECRET, { algorithms: ['HS256'] }) as RefreshPayload;
