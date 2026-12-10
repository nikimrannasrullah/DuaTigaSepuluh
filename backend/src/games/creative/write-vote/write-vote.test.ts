import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flush, makeRoom, startGame } from '../../../../test/helpers.js';
import { POINTS_PER_VOTE, WINNER_BONUS, REVEAL_MS, LEADERBOARD_MS } from './engine.js';
import { STORY_READ_MS } from '../story-chain/index.js';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

function threePlayers(room: any) {
  return ['A', 'B', 'C'].map((n, i) => room.join(n, `s${i}`)).map((r: any) => r.player);
}

describe('Caption Battle', () => {
  it('keeps authors anonymous, blocks self-votes and scores votes', async () => {
    const { room, transport } = makeRoom();
    const [a, b, c] = threePlayers(room);
    await startGame(room, vi, 'caption-battle', { rounds: 2, writeTime: 30, voteTime: 20 });
    expect(transport.last('host-socket', 'game:host').scene.emoji).toBeTruthy();
    room.handleInput(a.id, 'submit', { round: 1, text: 'Quarterly purr-formance' });
    room.handleInput(b.id, 'submit', { round: 1, text: 'Meeting adjourned' });
    room.handleInput(c.id, 'submit', { round: 1, text: 'Where is my tuna' });
    await flush();
    const host = transport.last('host-socket', 'game:host');
    expect(host.phase).toBe('vote');
    expect(JSON.stringify(host.entries)).not.toContain(a.id); // no authors during voting
    const pa = transport.last(a.socketId, 'game:player');
    expect(pa.entries).toHaveLength(2); // own caption hidden from own ballot
    const idOf = (t: string) => host.entries.find((e: any) => e.text === t).id;
    room.handleInput(a.id, 'vote', { round: 1, id: idOf('Quarterly purr-formance') }); // self-vote ignored
    room.handleInput(a.id, 'vote', { round: 1, id: idOf('Where is my tuna') });
    room.handleInput(b.id, 'vote', { round: 1, id: idOf('Where is my tuna') });
    room.handleInput(c.id, 'vote', { round: 1, id: idOf('Meeting adjourned') });
    await flush();
    const rev = transport.last('host-socket', 'game:host');
    expect(rev.phase).toBe('reveal');
    const tuna = rev.results.find((r: any) => r.authorId === c.id);
    expect(tuna).toMatchObject({ votes: 2, winner: true });
    expect(room.scores.get(c.id)).toBe(2 * POINTS_PER_VOTE + WINNER_BONUS);
    expect(room.scores.get(b.id)).toBe(POINTS_PER_VOTE);
    expect(room.scores.get(a.id)).toBe(0);
  });
});

describe('Story Chain', () => {
  it('adds the winning line to the story and ends with a read-through', async () => {
    const { room, transport } = makeRoom();
    const [a, b, c] = threePlayers(room);
    await startGame(room, vi, 'story-chain', { rounds: 3, writeTime: 30, voteTime: 20 });
    let host = transport.last('host-socket', 'game:host');
    expect(host.story).toHaveLength(1);
    for (let round = 1; round <= 3; round++) {
      room.handleInput(a.id, 'submit', { round, text: `A line ${round}` });
      room.handleInput(b.id, 'submit', { round, text: `B line ${round}` });
      await vi.advanceTimersByTimeAsync(30_001); // C never writes: time runs out
      host = transport.last('host-socket', 'game:host');
      expect(host.phase).toBe('vote');
      const bId = host.entries.find((e: any) => e.text.startsWith('B')).id;
      room.handleInput(a.id, 'vote', { round, id: bId });
      room.handleInput(c.id, 'vote', { round, id: bId });
      await flush(); // B cannot vote for anything but A's line; still waiting on B
      room.handleInput(b.id, 'vote', { round, id: host.entries.find((e: any) => e.text.startsWith('A')).id });
      await flush();
      expect(transport.last('host-socket', 'game:host').phase).toBe('reveal');
      await vi.advanceTimersByTimeAsync(REVEAL_MS + LEADERBOARD_MS + 10);
    }
    host = transport.last('host-socket', 'game:host');
    expect(host.phase).toBe('story');
    expect(host.story.map((l: any) => l.text)).toEqual(['Once upon a time, a test began.', 'B line 1', 'B line 2', 'B line 3']);
    await vi.advanceTimersByTimeAsync(STORY_READ_MS + 10);
    expect(room.status).toBe('GAME_FINISHED');
    expect(room.results?.highlights.join(' ')).toContain('Head author: B');
  });
});
