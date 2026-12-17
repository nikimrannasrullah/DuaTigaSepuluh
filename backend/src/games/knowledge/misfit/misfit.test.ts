import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flush, makeRoom, startGame } from '../../../../test/helpers.js';
import { buildRound } from './index.js';
import { MISFIT_SETS } from './sets.js';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('Misfit rounds', () => {
  it('puts the misfit in every position, not always first', () => {
    const positions = new Set<number>();
    let x = 7;
    const random = () => ((x = (x * 9301 + 49297) % 233280) / 233280);
    for (let i = 0; i < 200; i++) {
      const r = buildRound(MISFIT_SETS[i % MISFIT_SETS.length], random);
      expect(r.items).toHaveLength(4);
      expect(new Set(r.items).size).toBe(4);
      expect(r.items[r.correctIndex]).toBe(MISFIT_SETS[i % MISFIT_SETS.length].odd);
      positions.add(r.correctIndex);
    }
    expect(positions).toEqual(new Set([0, 1, 2, 3]));
  });
});

describe('Misfit flow', () => {
  it('scores the right answer and reveals the reason', async () => {
    const { room, transport } = makeRoom();
    const [a, b] = ['A', 'B'].map((n, i) => room.join(n, `s${i}`)).map((r) => (r.ok ? r.player : null)!);
    await startGame(room, vi, 'misfit', { rounds: 5, questionTime: 10 });
    const player = transport.last(a.socketId!, 'game:player');
    expect(player.phase).toBe('question');
    expect(player.result).toBeNull();
    room.handleInput(a.id, 'answer', { round: 1, choice: 0 });
    room.handleInput(b.id, 'answer', { round: 1, choice: 1 });
    await flush();
    const host = transport.last('host-socket', 'game:host');
    expect(host.phase).toBe('reveal');
    expect(host.reveal.reason.length).toBeGreaterThan(5);
    const winner = host.reveal.correctIndex === 0 ? a : host.reveal.correctIndex === 1 ? b : null;
    if (winner) expect(room.scores.get(winner.id)).toBeGreaterThanOrEqual(500);
  });
});
