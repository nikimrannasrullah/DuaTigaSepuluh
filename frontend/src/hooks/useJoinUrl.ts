import { useEffect, useState } from 'react';
import type { RuntimeConfig } from '@dts/shared';
import { getRuntimeConfig } from '../services/api';

const LOCAL = /^(localhost|127\.\d+\.\d+\.\d+|\[::1\])$/;

/**
 * The base URL phones should open. Order: PUBLIC_URL (Cloudflare Tunnel / domain) → the address the host is already
 * using if it is reachable from the LAN → this machine's LAN IP with the current port (when the host opened localhost).
 */
export function useJoinBase(): { base: string; config: RuntimeConfig | null } {
  const [config, setConfig] = useState<RuntimeConfig | null>(null);
  useEffect(() => {
    getRuntimeConfig().then(setConfig).catch(() => setConfig(null));
  }, []);
  const loc = window.location;
  let base = loc.origin;
  if (config?.publicUrl) base = config.publicUrl;
  else if (LOCAL.test(loc.hostname) && config?.lanAddresses[0]) base = `${loc.protocol}//${config.lanAddresses[0]}${loc.port ? `:${loc.port}` : ''}`;
  return { base, config };
}
