import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flush, makeRoom, startGame } from '../../../../test/helpers.js';
import { buildChallenge } from './challenges.js';
import { ANSWER_MS } from './index.js';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('Memory Rush challenges', () => {
  it('builds valid challenges of every kind', () => {
    for (const kind of ['missing', 'count', 'order', 'color'] as const) {
      for (const n of [4, 6, 8]) {
        for (let seed = 0; seed < 20; seed++) {
          let x = seed + 1;
          const random = () => ((x = (x * 9301 + 49297) % 233280) / 233280);
          const c = buildChallenge(kind, n, random);
          expect(c.choices).toHaveLength(4);
          expect(new Set(c.choices).size).toBe(4);
          expect(c.correctIndex).toBeGreaterThanOrEqual(0);
          if (kind === 'missing') expect(c.items.map((i) => `${i.symbol} ${i.name}`)).not.toContain(c.choices[c.correctIndex]);
          if (kind === 'count') {
            const target = c.question.split(' ')[2];
            expect(c.items.filter((i) => i.symbol === target)).toHaveLength(Number(c.choices[c.correctIndex]));
          }
        }
      }
    }
  });
});

describe('Memory Rush flow', () => {
  it('hides the items while the question is open and scores correct answers', async () => {
    const { room, transport } = makeRoom();
    const [a, b] = ['A', 'B'].map((n, i) => room.join(n, `s${i}`)).map((r) => (r.ok ? r.player : null)!);
    await startGame(room, vi, 'memory-rush', { rounds: 3, difficulty: 'easy' });
    let host = transport.last('host-socket', 'game:host');
    expect(host.phase).toBe('memorise');
    expect(host.items.length).toBeGreaterThan(0);
    expect(host.question).toBeNull();
    await vi.advanceTimersByTimeAsync(host.memoriseTime * 1000 + 10);
    host = transport.last('host-socket', 'game:host');
    expect(host.phase).toBe('question');
    expect(host.items).toBeNull();
    expect(transport.last(a.socketId!, 'game:player').items).toBeNull();
    // Find the right answer by trying: the server tells us only after the reveal.
    room.handleInput(a.id, 'answer', { round: 1, choice: 0 });
    room.handleInput(b.id, 'answer', { round: 1, choice: 1 });
    await flush();
    host = transport.last('host-socket', 'game:host');
    expect(host.phase).toBe('reveal');
    const correct = host.reveal.correctIndex;
    const winner = correct === 0 ? a : correct === 1 ? b : null;
    if (winner) expect(room.scores.get(winner.id)).toBeGreaterThan(0);
    expect(ANSWER_MS).toBeGreaterThan(0);
  });
});
