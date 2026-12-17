import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flush, makeRoom, startGame } from '../../../../test/helpers.js';
import { EMOJI_PUZZLES } from './puzzles.js';
import { REVEAL_MS, buildPuzzle } from './index.js';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('Emoji Decode', () => {
  it('has a big pool with unique answers per category and enough wrong choices', () => {
    expect(EMOJI_PUZZLES.length).toBeGreaterThanOrEqual(250);
    const keys = EMOJI_PUZZLES.map((r) => `${r[0]}:${r[2]}`);
    expect(new Set(keys).size).toBe(keys.length);
    const p = buildPuzzle(EMOJI_PUZZLES[0], Math.random);
    expect(new Set(p.choices).size).toBe(4);
    expect(p.choices[p.correctIndex]).toBe(EMOJI_PUZZLES[0][2]);
  });

  it('scores correct answers, shows the leaderboard with the answer, and never repeats in a room', async () => {
    const { room, transport } = makeRoom({ random: Math.random });
    const [a, b] = ['A', 'B'].map((n, i) => room.join(n, `s${i}`)).map((r) => (r.ok ? r.player : null)!);
    await startGame(room, vi, 'emoji-decode', { rounds: 5, questionTime: 20 });
    const seen: string[] = [];
    for (let round = 1; round <= 5; round++) {
      const host = transport.last('host-socket', 'game:host');
      expect(host.phase).toBe('question');
      expect(JSON.stringify(host)).not.toContain('correctIndex');
      seen.push(host.puzzle.id);
      const pa = transport.last(a.socketId!, 'game:player');
      // Find the right answer through a correct reveal: A answers 0, B answers 1.
      room.handleInput(a.id, 'answer', { round, choice: 0 });
      room.handleInput(b.id, 'answer', { round, choice: 1 });
      await flush();
      const rev = transport.last('host-socket', 'game:host');
      expect(rev.phase).toBe('reveal');
      expect(rev.leaderboard).toHaveLength(2);
      const ra = rev.reveal.results.find((r: any) => r.playerId === a.id);
      expect(ra.correct).toBe(rev.reveal.correctIndex === 0);
      if (ra.correct) expect(ra.points).toBeGreaterThanOrEqual(500);
      expect(pa.puzzle.choices).toHaveLength(4);
      await vi.advanceTimersByTimeAsync(REVEAL_MS + 10);
    }
    expect(room.status).toBe('GAME_FINISHED');
    // Play again in the same room: no puzzle repeats.
    room.restartGame();
    await vi.advanceTimersByTimeAsync(2100);
    await flush();
    for (let round = 1; round <= 5; round++) {
      seen.push(transport.last('host-socket', 'game:host').puzzle.id);
      room.handleHostAction('skip', null);
      room.handleHostAction('skip', null);
      await flush();
    }
    expect(new Set(seen).size).toBe(10);
  });
});
