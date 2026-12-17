/** Fisher–Yates shuffle with an injectable random source (games pass ctx.random so tests are deterministic). */
export function shuffle<T>(arr: readonly T[], random: () => number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** `count` items from the pool in random order, repeating the pool (reshuffled) only if it runs out. */
export function drawRounds<T>(pool: readonly T[], count: number, random: () => number): T[] {
  const out: T[] = [];
  while (out.length < count && pool.length > 0) out.push(...shuffle(pool, random));
  return out.slice(0, count);
}

/** Indexes already used per room and pool, so playing the same game again in a room doesn't repeat content. */
const usedByRoom = new Map<string, Set<number>>();
const MAX_TRACKED = 5000;

/**
 * Like drawRounds, but remembers what this room has already seen from this pool and avoids it until the whole
 * pool has been used, then starts afresh.
 */
export function drawFresh<T>(pool: readonly T[], count: number, random: () => number, roomCode: string, poolName: string): T[] {
  if (pool.length === 0) return [];
  const key = `${roomCode}:${poolName}`;
  let used = usedByRoom.get(key);
  if (!used) {
    used = new Set();
    if (usedByRoom.size >= MAX_TRACKED) usedByRoom.delete(usedByRoom.keys().next().value!);
    usedByRoom.set(key, used);
  }
  const out: T[] = [];
  const picked: number[] = [];
  while (out.length < count) {
    let fresh = pool.map((_, i) => i).filter((i) => !used.has(i));
    if (fresh.length === 0) {
      // Everything has been seen: start the pool again, but not with what this game already picked.
      used.clear();
      for (const i of picked) used.add(i);
      fresh = pool.map((_, i) => i).filter((i) => !used.has(i));
      if (fresh.length === 0) {
        used.clear();
        fresh = pool.map((_, i) => i);
      }
    }
    for (const i of shuffle(fresh, random)) {
      if (out.length >= count) break;
      used.add(i);
      picked.push(i);
      out.push(pool[i]);
    }
  }
  return out;
}

/** For tests. */
export function resetFreshTracking(): void {
  usedByRoom.clear();
}
