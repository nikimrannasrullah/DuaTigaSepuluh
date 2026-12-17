import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flush, makeRoom, startGame } from '../../../../test/helpers.js';
import { CROWD_POINTS, TITLE_POINTS } from './index.js';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('Most Likely To', () => {
  it('rewards voting with the crowd and crowns the most-voted player', async () => {
    const { room, transport } = makeRoom();
    const [a, b, c, d] = ['A', 'B', 'C', 'D'].map((n, i) => (room.join(n, `s${i}`) as any).player);
    await startGame(room, vi, 'most-likely', { rounds: 3, voteTime: 15 });
    const view = transport.last(a.socketId!, 'game:player');
    expect(view.candidates.map((x: any) => x.playerId)).not.toContain(a.id);
    room.handleInput(a.id, 'vote', { round: 1, target: a.id }); // own vote: ignored
    room.handleInput(a.id, 'vote', { round: 1, target: c.id });
    room.handleInput(b.id, 'vote', { round: 1, target: c.id });
    room.handleInput(c.id, 'vote', { round: 1, target: d.id });
    await flush();
    expect(transport.last('host-socket', 'game:host').tally).toBeNull(); // votes stay secret until everyone is in
    room.handleInput(d.id, 'vote', { round: 1, target: a.id });
    await flush();
    const host = transport.last('host-socket', 'game:host');
    expect(host.phase).toBe('reveal');
    expect(host.winnerIds).toEqual([c.id]);
    expect(room.scores.get(a.id)).toBe(CROWD_POINTS);
    expect(room.scores.get(b.id)).toBe(CROWD_POINTS);
    expect(room.scores.get(c.id)).toBe(TITLE_POINTS);
    expect(room.scores.get(d.id)).toBe(0);
  });
});
