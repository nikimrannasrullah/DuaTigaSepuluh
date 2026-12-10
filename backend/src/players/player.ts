import crypto from 'node:crypto';

export interface PlayerRecord {
  id: string;
  nickname: string;
  color: string;
  /** Secret token kept on the phone (localStorage) to resume the same identity after a reconnect. */
  sessionToken: string;
  socketId: string | null;
  connected: boolean;
  joinedAt: number;
  lastSeen: number;
  /** Smoothed round-trip time in ms, measured by server pings. Used for fair reaction timing. */
  rttMs: number | null;
}

/** 128-bit random token, URL safe. */
export function newToken(bytes = 24): string {
  return crypto.randomBytes(bytes).toString('base64url');
}

export function newId(): string {
  return crypto.randomUUID();
}

/** Constant-time comparison for secret tokens. */
export function tokensEqual(a: string, b: string): boolean {
  const ab = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  return ab.length === bb.length && crypto.timingSafeEqual(ab, bb);
}
