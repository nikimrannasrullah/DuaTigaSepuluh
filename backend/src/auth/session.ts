import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { config } from '../config.js';

export const SESSION_COOKIE = 'dts_admin';
const MAX_AGE_MS = 12 * 60 * 60 * 1000;

function sign(data: string): string {
  return crypto.createHmac('sha256', config.adminSessionSecret).update(data).digest('base64url');
}

/** Stateless signed session token: base64url(json).signature */
export function createSessionToken(adminId: number, username: string): string {
  const body = Buffer.from(JSON.stringify({ sub: adminId, u: username, exp: Date.now() + MAX_AGE_MS })).toString('base64url');
  return `${body}.${sign(body)}`;
}

export function readSessionToken(token: string | undefined): { sub: number; u: string } | null {
  if (!token) return null;
  const [body, sig] = token.split('.');
  if (!body || !sig) return null;
  const expected = sign(body);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString()) as { sub: number; u: string; exp: number };
    if (typeof payload.exp !== 'number' || payload.exp < Date.now()) return null;
    return { sub: payload.sub, u: payload.u };
  } catch {
    return null;
  }
}

export function setSessionCookie(res: Response, token: string, secure: boolean): void {
  res.cookie(SESSION_COOKIE, token, { httpOnly: true, sameSite: 'strict', secure, maxAge: MAX_AGE_MS, path: '/' });
}

export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const session = readSessionToken(req.cookies?.[SESSION_COOKIE]);
  if (!session) {
    res.status(401).json({ error: 'Not signed in.' });
    return;
  }
  res.locals.admin = session;
  next();
}
