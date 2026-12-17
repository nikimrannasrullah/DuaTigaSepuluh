import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flush, makeRoom, startGame } from '../../../../test/helpers.js';
import { ODD_ONE_OUT_PAIRS } from './pairs.js';
import { ODD_ESCAPE_POINTS, RIGHT_VOTE_POINTS, TEAM_CATCH_POINTS, validClue } from './index.js';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('Odd One Out', () => {
  it('has 300+ distinct pairs and rejects clues that give the word away', () => {
    expect(ODD_ONE_OUT_PAIRS.length).toBeGreaterThanOrEqual(300);
    expect(validClue('yellow', 'Banana')).toBe(true);
    expect(validClue('bananas', 'Banana')).toBe(false);
    expect(validClue('two words', 'Banana')).toBe(false);
  });

  it('gives one player a different word, collects clues and scores a catch', async () => {
    const { room, transport } = makeRoom({ random: Math.random });
    const ps = ['A', 'B', 'C', 'D'].map((n, i) => room.join(n, `s${i}`)).map((r) => (r.ok ? r.player : null)!);
    await startGame(room, vi, 'odd-one-out', { rounds: 2, clueTime: 40, voteTime: 60 });
    const words = ps.map((p) => transport.last(p.socketId!, 'game:player').word as string);
    const odd = ps.find((p, i) => words.filter((w) => w === words[i]).length === 1)!;
    expect(odd).toBeTruthy();
    expect(JSON.stringify(transport.last('host-socket', 'game:host'))).not.toContain(words[0]);
    ps.forEach((p, i) => room.handleInput(p.id, 'clue', { round: 1, text: `clue${i}` }));
    await flush();
    let host = transport.last('host-socket', 'game:host');
    expect(host.phase).toBe('vote');
    expect(host.clues.map((c: any) => c.clue)).toEqual(['clue0', 'clue1', 'clue2', 'clue3']);
    for (const p of ps) room.handleInput(p.id, 'vote', { round: 1, playerId: p.id === odd.id ? ps.find((x) => x.id !== odd.id)!.id : odd.id });
    await flush();
    host = transport.last('host-socket', 'game:host');
    expect(host.phase).toBe('reveal');
    expect(host.reveal.caught).toBe(true);
    expect(host.leaderboard).toHaveLength(4);
    expect(room.scores.get(odd.id)).toBe(0);
    for (const p of ps) if (p.id !== odd.id) expect(room.scores.get(p.id)).toBe(TEAM_CATCH_POINTS + RIGHT_VOTE_POINTS);
    expect(ODD_ESCAPE_POINTS).toBeGreaterThan(0);
  });
});
