import type { ErrorRequestHandler, RequestHandler } from 'express';
import { Prisma } from '@prisma/client';
import { ZodError } from 'zod';
import { AppError } from '../utils/AppError';

export const notFoundHandler: RequestHandler = (_req, _res, next) =>
  next(new AppError(404, 'NOT_FOUND', 'Route not found.'));

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  const send = (status: number, code: string, message: string, details?: unknown) =>
    res.status(status).json({ success: false, error: { code, message, details } });

  if (err instanceof AppError) return send(err.status, err.code, err.message, err.details);
  if (err instanceof ZodError) return send(400, 'VALIDATION_ERROR', 'Invalid input.', err.issues);
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') return send(409, 'CONFLICT', 'Resource already exists.');
    if (err.code === 'P2003') return send(400, 'FOREIGN_KEY_VIOLATION', 'Related resource does not exist.');
    if (err.code === 'P2025') return send(404, 'NOT_FOUND', 'Resource not found.');
  }
  if (err?.type === 'entity.parse.failed') return send(400, 'VALIDATION_ERROR', 'Malformed JSON.');

  console.error(err);
  return send(500, 'INTERNAL_SERVER_ERROR', 'Something went wrong.');
};
