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

/** Strip a trailing slash so URLs can be joined safely. */
const publicUrl = (process.env.PUBLIC_URL ?? '').trim().replace(/\/+$/, '') || null;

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
    .map((s) => s.trim().replace(/\/+$/, ''))
    .filter(Boolean),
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
