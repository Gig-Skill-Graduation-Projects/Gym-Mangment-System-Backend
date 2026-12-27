import type { RequestHandler } from 'express';
import type { ZodTypeAny } from 'zod';

type Schemas = { body?: ZodTypeAny; query?: ZodTypeAny; params?: ZodTypeAny };

export const validate =
  (schemas: Schemas): RequestHandler =>
  (req, _res, next) => {
    try {
      for (const key of ['body', 'query', 'params'] as const) {
        const schema = schemas[key];
        if (schema) Object.defineProperty(req, key, { value: schema.parse(req[key] ?? {}), writable: true, configurable: true });
      }
      next();
    } catch (err) {
      next(err);
    }
  };
