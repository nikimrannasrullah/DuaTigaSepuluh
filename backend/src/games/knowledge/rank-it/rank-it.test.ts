import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flush, makeRoom, startGame } from '../../../../test/helpers.js';
import { buildRound, rankPoints } from './index.js';
import { RANK_SETS } from './sets.js';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('Rank It', () => {
  it('never shows items already in the right order', () => {
    for (const set of RANK_SETS) {
      for (const random of [() => 0, () => 0.5, () => 0.999]) {
        const r = buildRound(set, random);
        expect(r.order).not.toEqual([0, 1, 2, 3]);
        expect(r.order.map((i) => r.items[i])).toEqual(set.items.map((i) => i.label));
      }
    }
  });

  it('scores places and a speed bonus for a perfect order', () => {
    expect(rankPoints([0, 1, 2, 3], [0, 1, 2, 3], 10000, 10000)).toEqual({ correctPlaces: 4, perfect: true, points: 1000 });
    expect(rankPoints([0, 1, 3, 2], [0, 1, 2, 3], 10000, 10000).points).toBe(300);
    expect(rankPoints([3, 2, 1, 0], [0, 1, 2, 3], 10000, 10000).points).toBe(0);
  });

  it('accepts only real orders and awards points at the reveal', async () => {
    const { room, transport } = makeRoom();
    const a = (room.join('A', 's0') as any).player;
    await startGame(room, vi, 'rank-it', { rounds: 3, questionTime: 20 });
    room.handleInput(a.id, 'order', { round: 1, order: [0, 0, 1, 2] });
    await flush();
    expect(transport.last('host-socket', 'game:host').phase).toBe('question');
    room.handleInput(a.id, 'order', { round: 1, order: [0, 1, 2, 3] });
    await flush();
    const host = transport.last('host-socket', 'game:host');
    expect(host.phase).toBe('reveal');
    expect(room.scores.get(a.id)).toBe(host.reveal.results[0].points);
  });
});
