import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flush, makeRoom, startGame } from '../../../../test/helpers.js';
import { reactionTime, roundPoints } from './scoring.js';
import { MIN_DELAY_MS } from './index.js';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('Reaction timing', () => {
  it('accepts the phone measurement only inside the window the server can verify', () => {
    // GO at 0, tap received at 300 ms, RTT 100 → valid window [160, 300]
    expect(reactionTime(0, 300, 220, 100)).toBe(220);
    expect(reactionTime(0, 300, 50, 100)).toBe(160); // claimed too fast → clamped up
    expect(reactionTime(0, 300, 900, 100)).toBe(300); // never slower than the server saw
    expect(reactionTime(0, 300, undefined, 100)).toBe(250); // no claim → server time minus half RTT
  });

  it('ranks with ties and spreads 1000 → 200 points', () => {
    const pts = roundPoints([{ t: 200 }, { t: 180 }, { t: 180 }, { t: 400 }], (x) => x.t);
    const values = [...pts.values()].map((v) => [v.place, v.points]);
    expect(values).toEqual([
      [1, 1000],
      [1, 1000],
      [3, 467],
      [4, 200],
    ]);
  });
});

describe('Reaction Rush game flow', () => {
  it('penalises false starts, ranks valid taps and accumulates over rounds', async () => {
    const { room, transport } = makeRoom({ random: () => 0 });
    const a = room.join('A', 'sa');
    const b = room.join('B', 'sb');
    const c = room.join('C', 'sc');
    if (!a.ok || !b.ok || !c.ok) throw new Error();
    await startGame(room, vi, 'reaction-rush', { rounds: 3, falseStartPenalty: 250 });

    // Before GO: C taps early → false start. Nothing about the delay is exposed to clients.
    expect(transport.last('sa', 'game:player').status).toBe('waiting');
    room.handleInput(c.player.id, 'tap', { round: 1, early: true });
    await flush();
    expect(transport.last('sc', 'game:player').status).toBe('false_start');

    await vi.advanceTimersByTimeAsync(MIN_DELAY_MS + 1); // random() = 0 → minimum delay
    expect(transport.last('sa', 'game:player').status).toBe('go');
    vi.advanceTimersByTime(250);
    room.handleInput(a.player.id, 'tap', { round: 1, early: false, clientMs: 200 });
    vi.advanceTimersByTime(100);
    room.handleInput(b.player.id, 'tap', { round: 1, early: false, clientMs: 300 });
    await flush();

    const host = transport.last('host-socket', 'game:host');
    expect(host.phase).toBe('results');
    const byName = Object.fromEntries(host.results.map((r: any) => [r.nickname, r]));
    expect(byName.A.rank).toBe(1);
    expect(byName.A.points).toBe(1000);
    expect(byName.B.points).toBe(200);
    expect(byName.C.falseStart).toBe(true);
    expect(room.scores.get(c.player.id)).toBe(0); // never below zero
    expect(transport.last('sa', 'game:player').timeMs).toBe(200);
  });

  it('a tap arriving after GO with the phone not yet green is a false start', async () => {
    const { room, transport } = makeRoom({ random: () => 0 });
    const a = room.join('A', 'sa');
    room.join('B', 'sb');
    if (!a.ok) throw new Error();
    await startGame(room, vi, 'reaction-rush', { rounds: 3 });
    await vi.advanceTimersByTimeAsync(MIN_DELAY_MS + 1);
    room.handleInput(a.player.id, 'tap', { round: 1, early: true });
    await flush();
    expect(transport.last('sa', 'game:player').status).toBe('false_start');
  });
});
