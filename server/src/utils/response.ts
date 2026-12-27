import type { Response } from 'express';

export const ok = (res: Response, data: unknown, status = 200) =>
  res.status(status).json({ success: true, data });

export const paginated = (res: Response, data: unknown[], page: number, limit: number, total: number) =>
  res.json({ success: true, data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } });
