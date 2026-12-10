import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { makeRoom, startGame, flush } from '../../../../test/helpers.js';
import { checkAnswer, speedScore } from './scoring.js';
import { LEADERBOARD_MS, REVEAL_MS } from './index.js';
import { SAMPLE_QUESTIONS } from '../../../../test/helpers.js';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('Brain Battle scoring', () => {
  it('follows 500 + round(500 × remaining / max)', () => {
    expect(speedScore(20000, 20000)).toBe(1000);
    expect(speedScore(10000, 20000)).toBe(750);
    expect(speedScore(0, 20000)).toBe(500);
    expect(speedScore(-5, 20000)).toBe(500);
    expect(speedScore(99999, 20000)).toBe(1000);
  });

  it('validates every answer format', () => {
    const [mc, tf, num, txt] = SAMPLE_QUESTIONS;
    expect(checkAnswer(mc, { choice: 1 })!.correct).toBe(true);
    expect(checkAnswer(mc, { choice: 0 })!.correct).toBe(false);
    expect(checkAnswer(mc, { choice: 9 })).toBeNull();
    expect(checkAnswer(tf, { choice: 0 })!.correct).toBe(true); // 0 = True
    expect(checkAnswer(tf, { choice: 1 })!.correct).toBe(false);
    expect(checkAnswer(num, { value: '206' })!.correct).toBe(true);
    expect(checkAnswer(num, { value: '2,06' })!.correct).toBe(true); // separators ignored
    expect(checkAnswer(num, { value: '205' })!.correct).toBe(false);
    expect(checkAnswer(num, { value: 'abc' })).toBeNull();
    expect(checkAnswer(txt, { value: '  tokyo ' })!.correct).toBe(true);
    expect(checkAnswer(txt, { value: 'Kyoto' })!.correct).toBe(false);
  });
});

describe('Brain Battle game flow', () => {
  it('scores server-side, locks answers, hides the answer until reveal, and finishes', async () => {
    const { room, transport } = makeRoom();
    const a = room.join('Aina', 'sa');
    const b = room.join('Badrul', 'sb');
    if (!a.ok || !b.ok) throw new Error();
    await startGame(room, vi, 'brain-battle', { rounds: 5, questionTime: 20 });

    // Question 1 (multiple choice, answer index 1)
    const hostView = transport.last('host-socket', 'game:host');
    expect(hostView.phase).toBe('question');
    expect(JSON.stringify(hostView)).not.toContain('"answer"');
    expect(hostView.reveal).toBeNull();
    const pView = transport.last('sa', 'game:player');
    expect(pView.question.choices).toHaveLength(4);
    expect(pView.result).toBeNull();

    vi.advanceTimersByTime(5000); // 15 s remaining of 20
    room.handleInput(a.player.id, 'answer', { round: 1, choice: 1 });
    room.handleInput(a.player.id, 'answer', { round: 1, choice: 0 }); // second answer ignored (locked)
    await flush();
    expect(transport.last('host-socket', 'game:host').answeredIds).toEqual([a.player.id]);
    room.handleInput(b.player.id, 'answer', { round: 1, choice: 2 }); // wrong; everyone answered → closes
    await flush();
    const reveal = transport.last('host-socket', 'game:host');
    expect(reveal.phase).toBe('reveal');
    expect(reveal.reveal.correctIndex).toBe(1);
    expect(reveal.reveal.distribution).toEqual([0, 1, 1, 0]);
    expect(room.scores.get(a.player.id)).toBe(875); // 500 + round(500 × 15/20)
    expect(room.scores.get(b.player.id)).toBe(0);
    expect(transport.last('sa', 'game:player').result).toEqual({ correct: true, points: 875, correctText: 'Pacific' });

    // A stale answer for round 1 must not count in round 2.
    await vi.advanceTimersByTimeAsync(REVEAL_MS + LEADERBOARD_MS + 10);
    room.handleInput(b.player.id, 'answer', { round: 1, choice: 0 });
    await flush();
    expect(transport.last('host-socket', 'game:host').answeredIds).toEqual([]);

    // Question 2 times out with no answers: nobody scores.
    await vi.advanceTimersByTimeAsync(20_001);
    expect(transport.last('host-socket', 'game:host').phase).toBe('reveal');
    expect(room.scores.get(b.player.id)).toBe(0);
    await vi.advanceTimersByTimeAsync(REVEAL_MS + LEADERBOARD_MS + 10);

    // Question 3 numeric, 4 text
    room.handleInput(a.player.id, 'answer', { round: 3, value: '206' });
    room.handleInput(b.player.id, 'answer', { round: 3, value: '206' });
    await flush();
    expect(room.scores.get(b.player.id)).toBeGreaterThanOrEqual(995); // answered almost instantly
    await vi.advanceTimersByTimeAsync(REVEAL_MS + LEADERBOARD_MS + 10);
    room.handleInput(a.player.id, 'answer', { round: 4, value: 'tokyo' });
    room.handleInput(b.player.id, 'answer', { round: 4, value: 'osaka' });
    await flush();
    await vi.advanceTimersByTimeAsync(REVEAL_MS + LEADERBOARD_MS + 10);
    await flush();

    // Only 4 sample questions exist, so the game ends after question 4 with a leaderboard.
    expect(room.status).toBe('GAME_FINISHED');
    expect(room.results!.leaderboard[0].nickname).toBe('Aina');
    expect(room.results!.winners).toEqual([a.player.id]);
  });

  it('closes the question early when the only unanswered player disconnects', async () => {
    const { room, transport } = makeRoom();
    const a = room.join('A', 'sa');
    room.join('B', 'sb');
    if (!a.ok) throw new Error();
    await startGame(room, vi, 'brain-battle', { rounds: 5 });
    room.handleInput(a.player.id, 'answer', { round: 1, choice: 1 });
    await flush();
    expect(transport.last('host-socket', 'game:host').phase).toBe('question');
    room.playerDisconnected('sb');
    await flush();
    expect(transport.last('host-socket', 'game:host').phase).toBe('reveal');
  });
});
