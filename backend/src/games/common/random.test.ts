import { describe, expect, it } from 'vitest';
import { drawFresh, resetFreshTracking } from './random.js';

describe('drawFresh', () => {
  it('does not repeat within a room until the pool is used up', () => {
    resetFreshTracking();
    const pool = Array.from({ length: 20 }, (_, i) => i);
    let x = 1;
    const random = () => ((x = (x * 9301 + 49297) % 233280) / 233280);
    const first = drawFresh(pool, 8, random, 'ABCD', 'test');
    const second = drawFresh(pool, 8, random, 'ABCD', 'test');
    expect(new Set([...first, ...second]).size).toBe(16);
    const third = drawFresh(pool, 8, random, 'ABCD', 'test'); // 4 fresh left, then the pool restarts
    expect(new Set(third).size).toBe(8);
    expect(third.slice(0, 4).every((v) => !first.includes(v) && !second.includes(v))).toBe(true);
    // Another room starts fresh.
    expect(drawFresh(pool, 20, random, 'WXYZ', 'test').sort((a, b) => a - b)).toEqual(pool);
  });
});
