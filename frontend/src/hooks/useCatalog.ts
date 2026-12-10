import { useEffect, useState } from 'react';
import { GAME_CATALOG, defaultSettings } from '@dts/shared';
import { getCatalog, type CatalogGame } from '../services/api';

let cache: CatalogGame[] | null = null;
const fallback: CatalogGame[] = GAME_CATALOG.map((g) => ({ ...g, defaults: defaultSettings(g) }));

/** Implemented and admin-enabled games. Falls back to the built-in catalogue if the API is unreachable. */
export function useCatalog(): { games: CatalogGame[]; loading: boolean } {
  const [games, setGames] = useState<CatalogGame[] | null>(cache);
  useEffect(() => {
    if (cache) return;
    getCatalog()
      .then((r) => {
        cache = r.games;
        setGames(r.games);
      })
      .catch(() => setGames(fallback));
  }, []);
  return { games: games ?? fallback, loading: games === null };
}
