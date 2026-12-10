import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flush, makeRoom, startGame } from '../../../../test/helpers.js';
import { closestPoints, parseGuess } from './scoring.js';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('Closest Wins scoring', () => {
  it('parses guesses and rewards closeness', () => {
    expect(parseGuess('1,234')).toBe(1234);
    expect(parseGuess('42.5')).toBe(42.5);
    expect(parseGuess('abc')).toBeNull();
    expect(closestPoints(206, 206, 1)).toEqual({ points: 1200, exact: true });
    expect(closestPoints(200, 206, 1).points).toBeGreaterThan(closestPoints(150, 206, 2).points);
    expect(closestPoints(1000, 206, 4).points).toBe(0);
  });
});

describe('Closest Wins flow', () => {
  it('hides the answer until the reveal and ranks by distance', async () => {
    const { room, transport } = makeRoom();
    const [a, b] = ['A', 'B'].map((n, i) => room.join(n, `s${i}`)).map((r) => (r.ok ? r.player : null)!);
    await startGame(room, vi, 'closest-wins', { rounds: 3, questionTime: 20 });
    let host = transport.last('host-socket', 'game:host');
    expect(host.phase).toBe('question');
    expect(JSON.stringify(host)).not.toContain('206'.repeat(1) + ',');
    expect(host.reveal).toBeNull();
    room.handleInput(a.id, 'guess', { round: 1, value: '200' });
    room.handleInput(a.id, 'guess', { round: 1, value: '206' }); // locked after first guess
    room.handleInput(b.id, 'guess', { round: 1, value: '500' });
    await flush();
    host = transport.last('host-socket', 'game:host');
    expect(host.phase).toBe('reveal');
    expect(host.reveal.answer).toBe(206);
    expect(host.reveal.results[0]).toMatchObject({ playerId: a.id, place: 1, guess: 200 });
    expect(room.scores.get(a.id)).toBeGreaterThan(room.scores.get(b.id));
  });
});
