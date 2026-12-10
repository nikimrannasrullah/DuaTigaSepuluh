import type { NextFunction, Request, Response } from 'express';
import { KeyedWindowLimiter } from './tokenBucket.js';

export function httpRateLimit(limit: number, windowMs: number, message = 'Too many requests. Please slow down.') {
  const limiter = new KeyedWindowLimiter(limit, windowMs);
  return (req: Request, res: Response, next: NextFunction) => {
    if (limiter.hit(req.ip ?? 'unknown')) return next();
    res.status(429).json({ error: message });
  };
}
