import type { GameMeta, GameSettings, RuntimeConfig } from '@dts/shared';

export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

export async function api<T>(path: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const { json, ...rest } = init;
  const res = await fetch(path, {
    credentials: 'same-origin',
    ...rest,
    headers: { ...(json !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(rest.headers ?? {}) },
    body: json !== undefined ? JSON.stringify(json) : rest.body,
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) throw new ApiError(data?.error ?? `Request failed (${res.status})`, res.status);
  return data as T;
}

export type CatalogGame = GameMeta & { defaults: GameSettings };

export const getCatalog = () => api<{ games: CatalogGame[] }>('/api/catalog');
export const getRuntimeConfig = () => api<RuntimeConfig>('/api/config');
export const checkRoom = (code: string) => api<{ code: string; players: number; maxPlayers: number; full: boolean }>(`/api/rooms/${encodeURIComponent(code)}`);
