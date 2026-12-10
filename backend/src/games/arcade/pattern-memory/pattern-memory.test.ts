import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flush, makeRoom, startGame } from '../../../../test/helpers.js';
import { RESULTS_MS, SHOW_LEAD_MS } from './index.js';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('Pattern Memory', () => {
  it('shows the pattern, hides it during input, and scores step by step', async () => {
    const { room, transport } = makeRoom();
    const [a, b] = ['A', 'B'].map((n, i) => room.join(n, `s${i}`)).map((r) => (r.ok ? r.player : null)!);
    await startGame(room, vi, 'pattern-memory', { rounds: 3, startLength: 3, speed: 'fast' });
    let host = transport.last('host-socket', 'game:host');
    expect(host.phase).toBe('show');
    const seq: number[] = host.sequence;
    expect(seq).toHaveLength(3);
    await vi.advanceTimersByTimeAsync(5000);
    host = transport.last('host-socket', 'game:host');
    expect(host.phase).toBe('input');
    expect(host.sequence).toBeNull();
    seq.forEach((pad, step) => room.handleInput(a.id, 'press', { round: 1, step, pad }));
    room.handleInput(b.id, 'press', { round: 1, step: 0, pad: seq[0] });
    room.handleInput(b.id, 'press', { round: 1, step: 0, pad: seq[0] }); // duplicate step ignored
    room.handleInput(b.id, 'press', { round: 1, step: 1, pad: (seq[1] + 1) % 4 }); // wrong
    await flush();
    host = transport.last('host-socket', 'game:host');
    expect(host.phase).toBe('results');
    const ra = host.results.find((r: any) => r.playerId === a.id);
    const rb = host.results.find((r: any) => r.playerId === b.id);
    expect(ra.completed).toBe(true);
    expect(rb).toMatchObject({ completed: false, progress: 1, points: 20 });
    await vi.advanceTimersByTimeAsync(RESULTS_MS + SHOW_LEAD_MS / 2);
    host = transport.last('host-socket', 'game:host');
    expect(host.round).toBe(2);
    expect(host.phase).toBe('show');
    expect(host.sequence.slice(0, 3)).toEqual(seq); // the pattern grows
    expect(host.sequence).toHaveLength(4);
  });
});
