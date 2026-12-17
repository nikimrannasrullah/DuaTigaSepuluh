import { describe, expect, it } from 'vitest';
import { pickFresh } from './fresh.js';

describe('pickFresh', () => {
  it('never repeats until the pool is used up, then starts over', () => {
    const pool = Array.from({ length: 10 }, (_, i) => `w${i}`);
    const seen = new Set<string>();
    const first = pickFresh(pool, 4, seen, (x) => x, Math.random);
    const second = pickFresh(pool, 4, seen, (x) => x, Math.random);
    expect(new Set([...first, ...second]).size).toBe(8);
    const third = pickFresh(pool, 4, seen, (x) => x, Math.random);
    expect(new Set(third).size).toBe(4);
    // The last two unseen words come first, then the pool restarts.
    expect(third.filter((w) => !first.includes(w) && !second.includes(w))).toHaveLength(2);
  });
});
