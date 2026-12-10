import { config } from '../config.js';

const publicOrigin = (() => {
  try {
    return config.publicUrl ? new URL(config.publicUrl).origin : null;
  } catch {
    return null;
  }
})();

const PRIVATE_HOST = /^(localhost|127\.\d+\.\d+\.\d+|\[::1\]|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+|[a-z0-9-]+\.local)$/i;

/**
 * Origin policy for HTTP CORS and Socket.IO.
 * - Requests without an Origin header (same-origin navigations, curl) are allowed.
 * - PUBLIC_URL and ALLOWED_ORIGINS are allowed.
 * - When ALLOWED_ORIGINS is empty, LAN / localhost origins are allowed so the platform works out of the box at home.
 */
export function isOriginAllowed(origin: string | undefined, hostHeader?: string): boolean {
  if (!origin) return true;
  let url: URL;
  try {
    url = new URL(origin);
  } catch {
    return false;
  }
  const normalized = `${url.protocol}//${url.host}`;
  if (hostHeader && url.host === hostHeader) return true;
  if (publicOrigin && normalized === publicOrigin) return true;
  if (config.allowedOrigins.includes(normalized)) return true;
  if (config.allowedOrigins.length === 0 && PRIVATE_HOST.test(url.hostname)) return true;
  return false;
}
