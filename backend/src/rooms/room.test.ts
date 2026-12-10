import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flush, makeRoom } from '../../test/helpers.js';
import { RoomManager } from './roomManager.js';
import { buildRegistry } from '../game-engine/registry.js';
import { FakeTransport, StaticContent } from '../../test/helpers.js';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('Room membership', () => {
  it('lets players join with a nickname and shows them in the lobby', () => {
    const { room, transport } = makeRoom();
    const res = room.join('Aina', 's1');
    expect(res.ok).toBe(true);
    const snap = transport.last('room:ABCD', 'room:state');
    expect(snap.players.map((p: any) => p.nickname)).toEqual(['Aina']);
    expect(snap.status).toBe('GAME_SELECTION');
  });

  it('rejects duplicate nicknames case-insensitively', () => {
    const { room } = makeRoom();
    room.join('Aina', 's1');
    const res = room.join('aina', 's2');
    expect(res).toEqual({ ok: false, error: expect.stringContaining('taken') });
  });

  it('rejects empty or symbol-only nicknames and strips markup', () => {
    const { room } = makeRoom();
    expect(room.join('   ', 's1').ok).toBe(false);
    expect(room.join('!!!', 's1').ok).toBe(false);
    const ok = room.join('<b>Bob</b>', 's2');
    expect(ok.ok && ok.player.nickname).toBe('bBob/b');
  });

  it('rejects player 31 when the room holds 30', () => {
    const { room } = makeRoom({ maxPlayers: 30 });
    for (let i = 0; i < 30; i++) expect(room.join(`P${i}`, `s${i}`).ok).toBe(true);
    const res = room.join('P30', 's30');
    expect(res).toEqual({ ok: false, error: expect.stringContaining('full') });
    expect(room.playerCount()).toBe(30);
  });

  it('reconnects a player to the same identity without duplicates', () => {
    const { room } = makeRoom();
    const res = room.join('Aina', 's1');
    if (!res.ok) throw new Error();
    room.playerDisconnected('s1');
    expect(room.getPlayer(res.player.id)!.connected).toBe(false);
    const found = room.findPlayerByToken(res.player.sessionToken)!;
    room.resume(found, 's2');
    expect(room.playerCount()).toBe(1);
    expect(room.getPlayer(res.player.id)!.connected).toBe(true);
    expect(room.getPlayer(res.player.id)!.socketId).toBe('s2');
  });

  it('removes (kicks) a player and notifies their socket', () => {
    const { room, transport } = makeRoom();
    const res = room.join('Aina', 's1');
    if (!res.ok) throw new Error();
    expect(room.removePlayer(res.player.id, 'kicked')).toBe(true);
    expect(transport.all('s1', 'room:kicked')).toHaveLength(1);
    expect(room.playerCount()).toBe(0);
    // Nickname is free again.
    expect(room.join('Aina', 's3').ok).toBe(true);
  });

  it('closes the room when the host does not return within the grace period', () => {
    const { room, transport } = makeRoom();
    room.hostDisconnected('host-socket');
    vi.advanceTimersByTime(59_000);
    expect(room.closed).toBe(false);
    room.attachHost('host-2');
    vi.advanceTimersByTime(10_000);
    expect(room.closed).toBe(false);
    room.hostDisconnected('host-2');
    vi.advanceTimersByTime(60_001);
    expect(room.closed).toBe(true);
    expect(transport.last('room:ABCD', 'room:ended')).toBeTruthy();
  });

  it('host token check is exact', () => {
    const { room } = makeRoom();
    expect(room.isHostToken(room.hostToken)).toBe(true);
    expect(room.isHostToken(room.hostToken.slice(0, -1) + 'x')).toBe(false);
  });
});

describe('Room game lifecycle', () => {
  it('runs intro → countdown → game, and supports change, restart and back to selection', async () => {
    const { room } = makeRoom();
    room.join('A', 's1');
    room.join('B', 's2');
    expect(room.startGame().ok).toBe(false); // no game selected
    expect(room.selectGame('reaction-rush', { rounds: 3 })).toEqual({ ok: true });
    expect(room.selectedGame!.settings.rounds).toBe(3);
    expect(room.selectGame('brain-battle', { rounds: 999 })).toEqual({ ok: true });
    expect(room.selectedGame!.settings.rounds).toBe(30); // clamped
    expect(room.startGame()).toEqual({ ok: true });
    expect(room.status).toBe('GAME_READY');
    expect(room.skipIntro()).toEqual({ ok: true });
    expect(room.status).toBe('GAME_STARTING');
    await vi.advanceTimersByTimeAsync(1001);
    await flush();
    expect(room.status).toBe('IN_GAME');
    expect(room.selectGame('reaction-rush', {}).ok).toBe(false); // cannot switch mid-game
    expect(room.restartGame()).toEqual({ ok: true });
    expect(room.status).toBe('GAME_READY');
    room.backToSelection();
    expect(room.status).toBe('GAME_SELECTION');
  });

  it('refuses to start a game below its minimum player count', () => {
    const { room } = makeRoom();
    room.join('A', 's1');
    room.selectGame('draw-and-guess', {});
    expect(room.startGame()).toEqual({ ok: false, error: expect.stringContaining('at least 2') });
  });

  it('ignores unknown games', () => {
    const { room } = makeRoom();
    expect(room.selectGame('nope' as any, {}).ok).toBe(false);
  });
});

describe('RoomManager', () => {
  it('creates unique codes and sweeps abandoned rooms', () => {
    const mgr = new RoomManager({
      transport: new FakeTransport(),
      content: new StaticContent(),
      games: buildRegistry(),
      maxPlayers: 30,
      hostGraceMs: 1000,
      maxRooms: 5,
      idleTimeoutMs: 10_000,
      cleanupIntervalMs: 5_000,
    });
    const codes = new Set<string>();
    for (let i = 0; i < 5; i++) codes.add(mgr.create()!.code);
    expect(codes.size).toBe(5);
    expect(mgr.create()).toBeNull(); // capacity reached, none abandoned yet
    vi.advanceTimersByTime(11_000);
    expect(mgr.sweep()).toBe(5);
    expect(mgr.count()).toBe(0);
    const r = mgr.create()!;
    expect(mgr.get(r.code.toLowerCase())).toBe(r);
  });
});

describe('Room leader', () => {
  it('is the first connected player, passes on while they are away and returns when they reconnect', () => {
    const { room } = makeRoom();
    expect(room.snapshot().leaderId).toBeNull();
    const a = room.join('Aina', 'sa');
    const b = room.join('Badrul', 'sb');
    if (!a.ok || !b.ok) throw new Error('join failed');
    expect(room.snapshot().leaderId).toBe(a.player.id);
    expect(room.isLeader(b.player.id)).toBe(false);
    room.playerDisconnected('sa');
    expect(room.snapshot().leaderId).toBe(b.player.id);
    room.resume(a.player, 'sa2');
    expect(room.snapshot().leaderId).toBe(a.player.id);
    room.removePlayer(a.player.id, 'left');
    expect(room.snapshot().leaderId).toBe(b.player.id);
  });
});
