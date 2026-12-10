import { getGameMeta, TAP_MAX_PER_SECOND, type TapFrenzyHostView, type TapFrenzyMode, type TapFrenzyPhase, type TapFrenzyPlayerView, type TapFrenzyResult } from '@dts/shared';
import type { GameContext, GameInstance, GameModule } from '../../../game-engine/types.js';
import { placeRank } from '../../../scoring/scoreboard.js';

export const READY_MS = 3000;
export const RESULTS_MS = 5000;
export const LEADERBOARD_MS = 4000;
/** Taps that arrive this soon after the whistle still count (they were sent in time but travelled). */
export const LATE_GRACE_MS = 400;
const LIVE_SYNC_MS = 250;

export function tapPoints(taps: number, place: number): number {
  return taps * 5 + (taps === 0 ? 0 : place === 1 ? 500 : place === 2 ? 300 : place === 3 ? 150 : 0);
}

interface Counter {
  taps: number;
  /** Last side tapped in alternate mode. */
  last: 'L' | 'R' | null;
}

class TapFrenzy implements GameInstance {
  private round = 0;
  private readonly totalRounds: number;
  private readonly roundMs: number;
  private phase: TapFrenzyPhase = 'ready';
  private mode: TapFrenzyMode = 'tap';
  private deadline: number | null = null;
  private startedAt = 0;
  private counters = new Map<string, Counter>();
  private results: TapFrenzyResult[] | null = null;
  private timer: number | null = null;
  private ticker: number | null = null;
  private best: { id: string; taps: number } | null = null;

  constructor(private readonly ctx: GameContext) {
    this.totalRounds = Number(ctx.settings.rounds);
    this.roundMs = Number(ctx.settings.roundTime) * 1000;
  }

  start(): void {
    this.next();
  }

  private next(): void {
    this.round++;
    if (this.round > this.totalRounds) return this.finish();
    this.mode = this.round % 2 === 0 ? 'alternate' : 'tap';
    this.phase = 'ready';
    this.counters.clear();
    this.results = null;
    this.deadline = this.ctx.now() + READY_MS;
    this.timer = this.ctx.setTimer(READY_MS, () => this.go());
    this.ctx.sync();
  }

  private go(): void {
    this.phase = 'tapping';
    this.startedAt = this.ctx.now();
    this.deadline = this.startedAt + this.roundMs;
    this.timer = this.ctx.setTimer(this.roundMs + LATE_GRACE_MS, () => this.close());
    this.tick();
    this.ctx.sync();
  }

  /** Live scores go out a few times a second rather than on every tap. */
  private tick(): void {
    this.ticker = this.ctx.setTimer(LIVE_SYNC_MS, () => {
      if (this.phase !== 'tapping') return;
      this.ctx.sync();
      this.tick();
    });
  }

  handleInput(playerId: string, type: string, payload: unknown): void {
    if (type !== 'taps' || this.phase !== 'tapping') return;
    const p = (payload ?? {}) as { round?: unknown; seq?: unknown };
    if (p.round !== this.round || typeof p.seq !== 'string' || p.seq.length === 0 || p.seq.length > 40) return;
    const now = this.ctx.now();
    if (now > this.deadline! + LATE_GRACE_MS) return;
    const c = this.counters.get(playerId) ?? { taps: 0, last: null };
    // Never more than a human-possible rate since the round began.
    const allowed = Math.ceil(((Math.min(now, this.deadline!) - this.startedAt) / 1000) * TAP_MAX_PER_SECOND) + 3;
    for (const ch of p.seq) {
      if (c.taps >= allowed) break;
      if (ch !== 'L' && ch !== 'R') continue;
      if (this.mode === 'alternate') {
        if (ch === c.last) continue; // same side twice in a row doesn't count
        c.last = ch;
      }
      c.taps++;
    }
    this.counters.set(playerId, c);
  }

  private close(): void {
    if (this.phase !== 'tapping') return;
    this.ctx.clearTimer(this.ticker);
    const entries = this.ctx.players().map((pl) => ({ pl, taps: this.counters.get(pl.id)?.taps ?? 0 }));
    this.results = placeRank(entries, (e) => -e.taps).map(({ item, place }) => {
      const points = tapPoints(item.taps, place);
      this.ctx.scores.award(item.pl.id, points);
      if (!this.best || item.taps > this.best.taps) this.best = { id: item.pl.id, taps: item.taps };
      return { playerId: item.pl.id, nickname: item.pl.nickname, color: item.pl.color, taps: item.taps, place, points };
    });
    this.phase = 'results';
    this.deadline = null;
    this.ctx.sync();
    this.timer = this.ctx.setTimer(RESULTS_MS, () => {
      this.phase = 'leaderboard';
      this.ctx.sync();
      this.timer = this.ctx.setTimer(LEADERBOARD_MS, () => {
        this.ctx.scores.commitRound();
        this.next();
      });
    });
  }

  handleHostAction(type: string): void {
    if (type !== 'skip') return;
    if (this.phase === 'ready') {
      this.ctx.clearTimer(this.timer);
      this.go();
    } else if (this.phase === 'tapping') {
      this.ctx.clearTimer(this.timer);
      this.close();
    } else {
      this.ctx.clearTimer(this.timer);
      this.ctx.scores.commitRound();
      this.next();
    }
  }

  private finish(): void {
    const name = this.best ? this.ctx.player(this.best.id)?.nickname : null;
    this.ctx.finish(this.best && name && this.best.taps > 0 ? [`Fastest fingers: ${name} (${this.best.taps} taps in one round)`] : []);
  }

  hostView(): TapFrenzyHostView {
    const live = this.ctx
      .players()
      .map((pl) => ({ playerId: pl.id, nickname: pl.nickname, color: pl.color, taps: this.counters.get(pl.id)?.taps ?? 0 }))
      .sort((a, b) => b.taps - a.taps);
    return {
      game: 'tap-frenzy',
      phase: this.phase,
      round: this.round,
      totalRounds: this.totalRounds,
      mode: this.mode,
      roundTime: this.roundMs / 1000,
      deadline: this.deadline,
      live,
      results: this.results,
      leaderboard: this.ctx.scores.leaderboard(),
      serverNow: this.ctx.now(),
    };
  }

  playerView(playerId: string): TapFrenzyPlayerView {
    const c = this.counters.get(playerId);
    const mine = this.results?.find((r) => r.playerId === playerId);
    return {
      game: 'tap-frenzy',
      phase: this.phase,
      round: this.round,
      totalRounds: this.totalRounds,
      mode: this.mode,
      deadline: this.deadline,
      taps: c?.taps ?? 0,
      nextSide: this.mode === 'alternate' ? (c?.last === 'L' ? 'right' : c?.last === 'R' ? 'left' : null) : null,
      result: mine ? { taps: mine.taps, place: mine.place, points: mine.points } : null,
      score: this.ctx.scores.get(playerId),
      rank: this.ctx.scores.rankOf(playerId),
      serverNow: this.ctx.now(),
    };
  }

  dispose(): void {
    this.ctx.clearTimer(this.timer);
    this.ctx.clearTimer(this.ticker);
  }
}

export const tapFrenzy: GameModule = {
  meta: getGameMeta('tap-frenzy')!,
  // Phones send batches of taps about 6 times a second.
  inputRateLimit: { perSecond: 12, burst: 24 },
  create: (ctx) => new TapFrenzy(ctx),
};
