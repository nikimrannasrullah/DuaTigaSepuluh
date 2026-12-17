import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flush, makeRoom, startGame } from '../../../../test/helpers.js';
import { FAKE_ARTIST_POOL } from './words.js';
import { ARTIST_CATCH_POINTS, FAKER_GUESS_POINTS, RIGHT_VOTE_POINTS, TURN_GAP_MS } from './index.js';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('Fake Artist', () => {
  it('has 300+ unique words', () => {
    expect(FAKE_ARTIST_POOL.length).toBeGreaterThanOrEqual(300);
    expect(new Set(FAKE_ARTIST_POOL.map((w) => w.word.toLowerCase())).size).toBe(FAKE_ARTIST_POOL.length);
  });

  it('hides the word from the faker, allows one line per turn, and lets a caught faker steal the round', async () => {
    const { room, transport } = makeRoom({ random: Math.random });
    const ps = ['A', 'B', 'C'].map((n, i) => room.join(n, `s${i}`)).map((r) => (r.ok ? r.player : null)!);
    await startGame(room, vi, 'fake-artist', { rounds: 1, laps: 1, turnTime: 20, voteTime: 40 });
    const views = ps.map((p) => transport.last(p.socketId!, 'game:player'));
    const faker = ps[views.findIndex((v) => v.role === 'faker')];
    const word = views.find((v) => v.role === 'artist').word;
    expect(transport.last(faker.socketId!, 'game:player').word).toBeNull();
    expect(JSON.stringify(transport.last('host-socket', 'game:host'))).not.toContain(word);
    let host = transport.last('host-socket', 'game:host');
    expect(host.seats[0].playerId).not.toBe(faker.id); // faker never goes first
    for (let t = 0; t < 3; t++) {
      host = transport.last('host-socket', 'game:host');
      const drawer = host.turn.playerId;
      const notDrawer = ps.find((p) => p.id !== drawer)!;
      room.handleInput(notDrawer.id, 'draw', { ops: [{ op: 'begin', id: 1, color: '#000', size: 10, erase: false, x: 5, y: 5 }] }); // not your turn
      room.handleInput(drawer, 'draw', {
        ops: [
          { op: 'begin', id: 7, color: '#000', size: 40, erase: true, x: 10, y: 10 },
          { op: 'points', id: 7, pts: [20, 20, 30, 30] },
          { op: 'begin', id: 8, color: '#000', size: 10, erase: false, x: 1, y: 1 }, // second line refused
        ],
      });
      room.handleInput(drawer, 'end', {});
      await vi.advanceTimersByTimeAsync(TURN_GAP_MS + 10);
    }
    host = transport.last('host-socket', 'game:host');
    expect(host.phase).toBe('vote');
    const full = transport.all('host-socket', 'game:event').filter((e: any) => e.type === 'draw:ops').flatMap((e: any) => e.payload.ops);
    const begins = full.filter((o: any) => o.op === 'begin');
    expect(begins).toHaveLength(3);
    expect(begins.every((o: any) => o.size === 10 && o.erase === false)).toBe(true);
    for (const p of ps) room.handleInput(p.id, 'vote', { round: 1, playerId: p.id === faker.id ? ps.find((x) => x.id !== faker.id)!.id : faker.id });
    await flush();
    expect(transport.last('host-socket', 'game:host').phase).toBe('guess');
    room.handleInput(faker.id, 'guess', { round: 1, text: word.toUpperCase() });
    await flush();
    host = transport.last('host-socket', 'game:host');
    expect(host.phase).toBe('reveal');
    expect(host.reveal).toMatchObject({ caught: true, guessedWord: true, word });
    expect(room.scores.get(faker.id)).toBe(FAKER_GUESS_POINTS);
    for (const p of ps) if (p.id !== faker.id) expect(room.scores.get(p.id)).toBe(RIGHT_VOTE_POINTS);
    expect(ARTIST_CATCH_POINTS).toBeGreaterThan(0);
  });
});
