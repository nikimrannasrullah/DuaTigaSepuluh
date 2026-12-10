import '../scripts/env.mjs';
import path from 'node:path';
import { repoDir } from '../scripts/env.mjs';

function int(name: string, fallback: number, min = 0): number {
  const raw = process.env[name];
  const n = raw === undefined || raw === '' ? fallback : Number(raw);
  return Number.isFinite(n) && n >= min ? Math.floor(n) : fallback;
}

const nodeEnv = process.env.NODE_ENV ?? 'development';
const isProd = nodeEnv === 'production';

const sessionSecret = process.env.ADMIN_SESSION_SECRET ?? '';
if (isProd && sessionSecret.length < 32) {
  throw new Error('ADMIN_SESSION_SECRET must be set to a random string of at least 32 characters in production.');
}

/**
 * Turn a URL-ish setting into a clean origin. A bare domain such as "play.example.com" gets https:// added
 * (a common mistake that otherwise blocks every browser connection), with a warning in the log.
 */
export function normalizeOrigin(raw: string, name: string): string | null {
  let v = raw.trim().replace(/\/+$/, '');
  if (!v) return null;
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(v)) {
    const scheme = /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(v) ? 'http' : 'https';
    console.warn(`[config] ${name} "${v}" has no http:// or https://. Using "${scheme}://${v}". Please fix this in your .env.`);
    v = `${scheme}://${v}`;
  }
  try {
    const u = new URL(v);
    return `${u.protocol}//${u.host}${u.pathname.replace(/\/+$/, '')}`;
  } catch {
    console.warn(`[config] Ignoring ${name} "${raw.trim()}": it is not a valid URL.`);
    return null;
  }
}

const publicUrl = normalizeOrigin(process.env.PUBLIC_URL ?? '', 'PUBLIC_URL');

export const config = {
  nodeEnv,
  isProd,
  port: int('PORT', 3000, 1),
  host: process.env.HOST ?? '0.0.0.0',
  databaseUrl: process.env.DATABASE_URL!,
  publicUrl,
  /** Optional LAN host/IP to advertise in join links (useful inside Docker where the container IP is not reachable). */
  lanHost: (process.env.LAN_HOST ?? '').trim() || null,
  /** Empty list = same-origin + LAN/private addresses are allowed (see multiplayer/origins.ts). */
  allowedOrigins: (process.env.ALLOWED_ORIGINS ?? '')
    .split(',')
    .map((s) => normalizeOrigin(s, 'ALLOWED_ORIGINS'))
    .filter((s): s is string => !!s)
    .map((s) => new URL(s).origin),
  adminSessionSecret: sessionSecret || 'dev-only-insecure-secret-change-me-please-0000',
  adminUsername: process.env.ADMIN_USERNAME ?? 'admin',
  adminPassword: process.env.ADMIN_PASSWORD ?? '',
  maxPlayersPerRoom: Math.min(30, int('MAX_PLAYERS_PER_ROOM', 30, 2)),
  maxRooms: int('MAX_ROOMS', 200, 1),
  /** Seconds between abandoned-room sweeps. */
  roomCleanupInterval: int('ROOM_CLEANUP_INTERVAL', 60, 5),
  /** Seconds a room may sit with nobody connected before it is removed. */
  roomIdleTimeout: int('ROOM_IDLE_TIMEOUT', 900, 30),
  /** Seconds the host may be disconnected before the room is closed. */
  hostReconnectGracePeriod: int('HOST_RECONNECT_GRACE_PERIOD', 120, 5),
  audioAssetPath: path.resolve(repoDir, process.env.AUDIO_ASSET_PATH ?? 'assets/audio'),
  frontendDist: path.resolve(repoDir, process.env.FRONTEND_DIST ?? 'frontend/dist'),
  trustProxy: process.env.TRUST_PROXY ?? (publicUrl ? '1' : 'loopback'),
  version: process.env.npm_package_version ?? '0.1.0',
} as const;

export type AppConfig = typeof config;
