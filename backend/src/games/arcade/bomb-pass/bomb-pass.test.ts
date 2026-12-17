import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BOMB_CORRECT_POINTS, BOMB_SURVIVOR_POINTS } from '@dts/shared';
import { flush, makeRoom, startGame } from '../../../../test/helpers.js';
import { BOMB_DECK, mathQuestion } from './deck.js';
import { BOOM_MS, FUSES } from './index.js';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('Bomb Pass', () => {
  it('has 500+ questions, each with three distinct choices', () => {
    expect(BOMB_DECK.length).toBeGreaterThanOrEqual(500);
    for (const e of BOMB_DECK) {
      const q = e.build(Math.random);
      expect(new Set(q.choices).size, q.text).toBe(3);
      expect(q.correct).toBeGreaterThanOrEqual(0);
    }
    for (let i = 0; i < 200; i++) {
      const m = mathQuestion(Math.random);
      expect(eval(m.text.replace('= ?', '').replace('×', '*').replace('−', '-'))).toBe(Number(m.choices[m.correct]));
    }
  });

  it('passes the bomb on a right answer and pays survivors when it explodes', async () => {
    const { room, transport } = makeRoom({ random: Math.random });
    const ps = ['A', 'B', 'C'].map((n, i) => room.join(n, `s${i}`)).map((r) => (r.ok ? r.player : null)!);
    await startGame(room, vi, 'bomb-pass', { rounds: 3, fuse: 'short' });
    let host = transport.last('host-socket', 'game:host');
    const first = host.holder.playerId;
    const holder = ps.find((p) => p.id === first)!;
    const view = transport.last(holder.socketId!, 'game:player');
    expect(view.holding).toBe(true);
    const other = ps.find((p) => p.id !== first)!;
    expect(transport.last(other.socketId!, 'game:player').question).toBeNull();
    // Wrong answers lock the holder out, so try every choice with pauses until one passes.
    let passed = false;
    for (let c = 0; c < 3 && !passed; c++) {
      room.handleInput(first, 'answer', { id: view.question.id, choice: c });
      await flush();
      passed = transport.last('host-socket', 'game:host').holder.playerId !== first;
      if (!passed) await vi.advanceTimersByTimeAsync(10);
    }
    if (passed) expect(room.scores.get(first)).toBe(BOMB_CORRECT_POINTS);
    // The fuse is random (15–30 s on short): step through time until it goes off.
    for (let s = 0; s <= FUSES.short[1] && transport.last('host-socket', 'game:host').phase !== 'boom'; s++) await vi.advanceTimersByTimeAsync(1000);
    host = transport.last('host-socket', 'game:host');
    expect(host.phase).toBe('boom');
    const loser = host.boom.loser.playerId;
    for (const p of ps) if (p.id !== loser) expect(room.scores.get(p.id)).toBeGreaterThanOrEqual(BOMB_SURVIVOR_POINTS);
    expect(host.leaderboard).toHaveLength(3);
    await vi.advanceTimersByTimeAsync(BOOM_MS + 10);
    host = transport.last('host-socket', 'game:host');
    expect(host.round).toBe(2);
    expect(host.holder.playerId).not.toBe(loser);
  });
});
