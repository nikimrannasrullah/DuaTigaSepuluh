import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flush, makeRoom, startGame } from '../../../../test/helpers.js';
import { READY_MS, RESULTS_MS } from './index.js';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('Tap Frenzy', () => {
  it('counts taps, caps impossible rates, and enforces alternation', async () => {
    const { room, transport } = makeRoom();
    const [a, b] = ['A', 'B'].map((n, i) => room.join(n, `s${i}`)).map((r) => (r.ok ? r.player : null)!);
    await startGame(room, vi, 'tap-frenzy', { rounds: 2, roundTime: 5 });
    room.handleInput(a.id, 'taps', { round: 1, seq: 'LLLL' }); // before GO: ignored
    await vi.advanceTimersByTimeAsync(READY_MS + 10);
    expect(transport.last('host-socket', 'game:host').phase).toBe('tapping');
    // Instantly after GO, a 40-tap burst is capped to a human rate.
    room.handleInput(b.id, 'taps', { round: 1, seq: 'L'.repeat(40) });
    await vi.advanceTimersByTimeAsync(1000);
    room.handleInput(a.id, 'taps', { round: 1, seq: 'LLLLLLLLLL' });
    await vi.advanceTimersByTimeAsync(4500);
    await flush();
    let host = transport.last('host-socket', 'game:host');
    expect(host.phase).toBe('results');
    const ra = host.results.find((r: any) => r.playerId === a.id);
    const rb = host.results.find((r: any) => r.playerId === b.id);
    expect(ra.taps).toBe(10);
    expect(rb.taps).toBeLessThanOrEqual(4);
    expect(ra.place).toBe(1);
    // Round 2 is Left-Right: repeated sides do not count.
    await vi.advanceTimersByTimeAsync(RESULTS_MS + READY_MS + 1000);
    host = transport.last('host-socket', 'game:host');
    expect(host.mode).toBe('alternate');
    expect(host.phase).toBe('tapping');
    room.handleInput(a.id, 'taps', { round: 2, seq: 'LRLRLLRR' });
    expect(transport.last('host-socket', 'game:host')).toBeTruthy();
    await vi.advanceTimersByTimeAsync(300);
    host = transport.last('host-socket', 'game:host');
    expect(host.live.find((l: any) => l.playerId === a.id).taps).toBe(6);
  });
});
