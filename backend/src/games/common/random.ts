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
