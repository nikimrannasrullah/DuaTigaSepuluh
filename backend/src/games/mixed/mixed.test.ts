import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MIXED_META, getGameMeta, sanitizeSettings, singleRoundSettings } from '@dts/shared';
import { flush, makeRoom, startGame } from '../../../test/helpers.js';
import { MIXED_INTRO_MS } from './index.js';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

function seq() {
  let x = 11;
  return () => ((x = (x * 9301 + 49297) % 233280) / 233280);
}

describe('Mixed Mode settings', () => {
  it('keeps only known games and falls back to the default when none are left', () => {
    expect(sanitizeSettings(MIXED_META, { games: 'misfit,nope,misfit,brain-battle', rounds: 6 }).games).toBe('misfit,brain-battle');
    expect(sanitizeSettings(MIXED_META, { games: 'story-chain,mixed' }).games).toBe(MIXED_META.settings[0].default);
  });

  it('turns every game into one round', () => {
    expect(singleRoundSettings(getGameMeta('brain-battle')!).rounds).toBe(1);
    expect(singleRoundSettings(getGameMeta('draw-and-guess')!).turns).toBe(1);
    expect(singleRoundSettings(getGameMeta('fake-artist')!)).toMatchObject({ rounds: 1, laps: 1 });
  });
});

describe('Mixed Mode flow', () => {
  it('refuses to start when no game in the mix fits the players', () => {
    const { room } = makeRoom();
    room.join('Solo', 's0');
    expect(room.selectGame('mixed', { games: 'caption-battle,bluff-it', rounds: 4 })).toEqual({ ok: true });
    const res = room.startGame();
    expect(res.ok).toBe(false);
  });

  it('plays one round per game, keeps one scoreboard and finishes', async () => {
    const { room, transport } = makeRoom({ random: seq() });
    const [a] = ['A', 'B'].map((n, i) => room.join(n, `s${i}`)).map((r) => (r.ok ? r.player : null)!);
    await startGame(room, vi, 'mixed', { games: 'brain-battle,misfit,stop-the-clock', rounds: 5 });

    const seen: string[] = [];
    let scored = 0;
    for (let i = 0; i < 400 && room.status === 'IN_GAME'; i++) {
      const host = transport.last('host-socket', 'game:host');
      if (host?.phase === 'play' && host.inner && seen[seen.length - 1] !== `${host.round}:${host.next.id}`) {
        seen.push(`${host.round}:${host.next.id}`);
        if (host.next.id === 'brain-battle') {
          // Answer the shuffled question correctly to check points survive into the next round.
          room.handleInput(a.id, 'answer', { round: 1, choice: host.inner.question.choices?.indexOf('Pacific') ?? 0, value: 'Tokyo' });
          await flush();
          scored = room.scores.get(a.id);
        }
      }
      await vi.advanceTimersByTimeAsync(1000);
      await flush();
    }
    expect(room.status).toBe('GAME_FINISHED');
    expect(seen.map((s) => Number(s.split(':')[0]))).toEqual([1, 2, 3, 4, 5]);
    const games = seen.map((s) => s.split(':')[1]);
    expect(new Set(games)).toEqual(new Set(['brain-battle', 'misfit', 'stop-the-clock']));
    for (let i = 1; i < games.length; i++) expect(games[i]).not.toBe(games[i - 1]);
    expect(room.results?.gameId).toBe('mixed');
    expect(room.results!.leaderboard.find((e) => e.playerId === a.id)!.score).toBeGreaterThanOrEqual(scored);
  });

  it('shows the next game on phones during the intro and lets the leader skip it', async () => {
    const { room, transport } = makeRoom();
    const [a] = ['A'].map((n, i) => room.join(n, `s${i}`)).map((r) => (r.ok ? r.player : null)!);
    await startGame(room, vi, 'mixed', { games: 'misfit', rounds: 4 });
    let view = transport.last(a.socketId!, 'game:player');
    expect(view.phase).toBe('intro');
    expect(view.next.id).toBe('misfit');
    expect(view.inner).toBeNull();
    room.handleHostAction('skip', null);
    await flush();
    view = transport.last(a.socketId!, 'game:player');
    expect(view.phase).toBe('play');
    expect(view.inner.game).toBe('misfit');
    expect(MIXED_INTRO_MS).toBeGreaterThan(1000);
  });
});

describe('Mixed Mode with every game', () => {
  it.each(MIXED_META.settings[0].type === 'multi' ? MIXED_META.settings[0].options.map((o) => o.value) : [])('runs %s as single rounds and finishes', async (id) => {
    const { room, transport } = makeRoom({ random: seq() });
    ['A', 'B', 'C', 'D'].forEach((n, i) => room.join(n, `s${i}`));
    await startGame(room, vi, 'mixed', { games: id, rounds: 4 });
    const rounds = new Set<number>();
    for (let i = 0; i < 2000 && room.status === 'IN_GAME'; i++) {
      const host = transport.last('host-socket', 'game:host');
      if (host?.inner) {
        rounds.add(host.round);
        expect(host.inner.game ?? id).toBeTruthy();
      }
      await vi.advanceTimersByTimeAsync(1000);
      await flush();
    }
    expect(room.status).toBe('GAME_FINISHED');
    expect([...rounds]).toEqual([1, 2, 3, 4]);
  });
});
