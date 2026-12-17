/**
 * Pick `count` items from a pool, preferring ones this room has not seen yet. Picked ids are added to `seen`.
 * When the unseen part of the pool runs out, the seen set is cleared (keeping this pick) so play can go on forever.
 */
export function pickFresh<T>(pool: readonly T[], count: number, seen: Set<string>, idOf: (item: T) => string, random: () => number): T[] {
  const shuffled = shuffleWith([...pool], random);
  const out: T[] = [];
  const taken = new Set<string>();
  for (const item of shuffled) {
    if (out.length >= count) break;
    const id = idOf(item);
    if (seen.has(id) || taken.has(id)) continue;
    out.push(item);
    taken.add(id);
  }
  if (out.length < count) {
    seen.clear();
    for (const item of shuffled) {
      if (out.length >= count) break;
      const id = idOf(item);
      if (taken.has(id)) continue;
      out.push(item);
      taken.add(id);
    }
  }
  for (const id of taken) seen.add(id);
  return out;
}

export function shuffleWith<T>(arr: T[], random: () => number): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
