import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HIVE_POINTS_PER_MATCH, HIVE_TOP_BONUS } from '@dts/shared';
import { flush, makeRoom, startGame } from '../../../../test/helpers.js';
import { autoGroup } from './grouping.js';
import { HIVE_MIND_PROMPTS } from './prompts.js';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('Hive Mind', () => {
  it('groups plurals, case and small typos together', () => {
    const groups = autoGroup([
      { playerId: 'a', text: 'Bananas' },
      { playerId: 'b', text: 'banana' },
      { playerId: 'c', text: 'Bananna' },
      { playerId: 'd', text: 'Lemon' },
      { playerId: 'e', text: 'a lemon!' },
      { playerId: 'f', text: 'Pineapple' },
    ]);
    expect(groups).toEqual([['a', 'b', 'c'], ['d', 'e'], ['f']]);
    expect(HIVE_MIND_PROMPTS.length).toBeGreaterThanOrEqual(200);
  });

  it('lets only the leader merge groups, then scores matches', async () => {
    const { room, transport } = makeRoom();
    const [a, b, c, d] = ['A', 'B', 'C', 'D'].map((n, i) => room.join(n, `s${i}`)).map((r) => (r.ok ? r.player : null)!);
    await startGame(room, vi, 'hive-mind', { rounds: 3, answerTime: 25, reviewTime: 20 });
    room.handleInput(a.id, 'answer', { round: 1, text: 'Banana' });
    room.handleInput(b.id, 'answer', { round: 1, text: 'bananas' });
    room.handleInput(c.id, 'answer', { round: 1, text: 'Lemon' });
    room.handleInput(d.id, 'answer', { round: 1, text: 'Yellow apple' });
    await flush();
    let host = transport.last('host-socket', 'game:host');
    expect(host.phase).toBe('review');
    expect(host.groups.map((g: any) => g.members.length)).toEqual([2, 1, 1]);
    const [banana, lemon] = host.groups;
    room.handleInput(b.id, 'merge', { round: 1, from: lemon.id, into: banana.id }); // B is not the leader
    await flush();
    expect(transport.last('host-socket', 'game:host').groups).toHaveLength(3);
    expect(transport.last(a.socketId!, 'game:player').isLeader).toBe(true);
    room.handleInput(a.id, 'merge', { round: 1, from: lemon.id, into: banana.id });
    room.handleInput(a.id, 'done', { round: 1 });
    await flush();
    host = transport.last('host-socket', 'game:host');
    expect(host.phase).toBe('reveal');
    expect(host.groups[0]).toMatchObject({ points: 3 * HIVE_POINTS_PER_MATCH + HIVE_TOP_BONUS, top: true });
    expect(room.scores.get(c.id)).toBe(3 * HIVE_POINTS_PER_MATCH + HIVE_TOP_BONUS);
    expect(room.scores.get(d.id)).toBe(0);
    expect(host.leaderboard[0].score).toBe(500);
  });
});
