import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flush, makeRoom, startGame } from '../../../../test/helpers.js';
import { READY_MS, clockPoints } from './index.js';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('Stop the Clock', () => {
  it('rewards closeness', () => {
    expect(clockPoints(0, 1)).toBe(1200);
    expect(clockPoints(500, 2)).toBeGreaterThan(clockPoints(1500, 3));
    expect(clockPoints(5000, 4)).toBe(0);
  });

  it('ranks the closest stop first', async () => {
    const { room, transport } = makeRoom();
    const [a, b] = ['A', 'B'].map((n, i) => (room.join(n, `s${i}`) as any).player);
    await startGame(room, vi, 'stop-the-clock', { rounds: 3, visibleFor: '2' });
    await vi.advanceTimersByTimeAsync(READY_MS + 5);
    const host = transport.last('host-socket', 'game:host');
    expect(host.phase).toBe('running');
    await vi.advanceTimersByTimeAsync(host.targetMs - 300);
    room.handleInput(a.id, 'stop', { round: 1 });
    await vi.advanceTimersByTimeAsync(1500);
    room.handleInput(b.id, 'stop', { round: 1 });
    await flush();
    const res = transport.last('host-socket', 'game:host');
    expect(res.phase).toBe('results');
    expect(res.results[0].playerId).toBe(a.id);
    expect(room.scores.get(a.id)).toBeGreaterThan(room.scores.get(b.id));
  });
});
