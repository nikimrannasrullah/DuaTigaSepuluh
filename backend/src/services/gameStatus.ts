import { GAME_CATALOG, defaultSettings, sanitizeSettings, type GameMeta, type GameSettings } from '@dts/shared';
import { prisma } from '../database/client.js';

/** Cached per-game admin configuration (active flag + default settings). */
const state = new Map<string, { active: boolean; defaults: GameSettings }>();

export async function refreshGameStatus(): Promise<void> {
  const rows = await prisma.game.findMany();
  state.clear();
  for (const meta of GAME_CATALOG) {
    const row = rows.find((r) => r.id === meta.id);
    let stored: unknown = {};
    try {
      stored = JSON.parse(row?.defaultSettings ?? '{}');
    } catch {
      stored = {};
    }
    state.set(meta.id, {
      active: row ? row.active : true,
      defaults: sanitizeSettings(meta, { ...defaultSettings(meta), ...(stored as object) }),
    });
  }
}

export function isGameActive(id: string): boolean {
  return state.get(id)?.active ?? true;
}

export function gameDefaults(meta: GameMeta): GameSettings {
  return state.get(meta.id)?.defaults ?? defaultSettings(meta);
}

export function publicCatalog(): (GameMeta & { defaults: GameSettings })[] {
  return GAME_CATALOG.filter((g) => isGameActive(g.id)).map((g) => ({ ...g, defaults: gameDefaults(g) }));
}
