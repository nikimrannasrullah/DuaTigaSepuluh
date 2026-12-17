import { getGameMeta, type StopClockHostView, type StopClockPhase, type StopClockPlayerView, type StopClockResult } from '@dts/shared';
import type { GameContext, GameInstance, GameModule } from '../../../game-engine/types.js';
import { placeRank } from '../../../scoring/scoreboard.js';
import { reactionTime } from '../reaction-rush/scoring.js';

export const READY_MS = 3500;
export const RESULTS_MS = 6000;
/** The round closes this long after the target if someone never presses STOP. */
export const OVERTIME_MS = 4000;
export const PERFECT_MS = 20;

/** Targets between 4.0 and 9.5 seconds, in half-second steps. */
export function pickTarget(random: () => number): number {
  return 4000 + Math.floor(random() * 12) * 500;
}

/** Up to 800 points for accuracy (nothing once 2 s off), a bonus for the top three, and a bonus for a perfect stop. */
export function clockPoints(offMs: number, place: number): number {
  const accuracy = Math.max(0, Math.round(800 * (1 - offMs / 2000)));
  const placeBonus = place === 1 ? 200 : place === 2 ? 100 : place === 3 ? 50 : 0;
  return accuracy + placeBonus + (offMs <= PERFECT_MS ? 200 : 0);
}

class StopTheClock implements GameInstance {
  private round = 0;
  private readonly totalRounds: number;
  private readonly visibleMs: number;
  private phase: StopClockPhase = 'ready';
  private target = 5000;
  private deadline: number | null = null;
  private startedAt: number | null = null;
  private stops = new Map<string, number>();
  private eligible = new Set<string>();
  private results: StopClockResult[] | null = null;
  private timer: number | null = null;
  private best: { id: string; off: number } | null = null;

  constructor(private readonly ctx: GameContext) {
    this.totalRounds = Number(ctx.settings.rounds);
    this.visibleMs = Number(ctx.settings.visibleFor ?? 2) * 1000;
  }

  start(): void {
    this.next();
  }

  private next(): void {
    this.round++;
    if (this.round > this.totalRounds) return this.finish();
    this.phase = 'ready';
    this.target = pickTarget(this.ctx.random);
    this.stops.clear();
    this.results = null;
    this.startedAt = null;
    this.deadline = this.ctx.now() + READY_MS;
    this.timer = this.ctx.setTimer(READY_MS, () => this.go());
    this.ctx.sync();
  }

  private go(): void {
    this.phase = 'running';
    this.eligible = new Set(this.ctx.connectedPlayers().map((p) => p.id));
    this.startedAt = this.ctx.now();
    this.deadline = this.startedAt + this.target + OVERTIME_MS;
    this.timer = this.ctx.setTimer(this.target + OVERTIME_MS, () => this.close());
    this.ctx.sync();
  }

  handleInput(playerId: string, type: string, payload: unknown): void {
    if (type !== 'stop' || this.phase !== 'running' || this.startedAt === null) return;
    const p = (payload ?? {}) as { round?: unknown; clientMs?: unknown };
    if (p.round !== this.round || this.stops.has(playerId)) return;
    const ms = reactionTime(this.startedAt, this.ctx.now(), p.clientMs, this.ctx.latency(playerId));
    this.eligible.add(playerId);
    this.stops.set(playerId, ms);
    this.ctx.sync();
    if (this.allIn()) this.close();
  }

  private allIn(): boolean {
    return [...this.eligible].every((id) => this.stops.has(id) || !this.ctx.player(id)?.connected) && this.stops.size > 0;
  }

  private close(): void {
    if (this.phase !== 'running') return;
    this.ctx.clearTimer(this.timer);
    const stopped = [...this.stops.entries()].map(([id, ms]) => ({ id, ms, off: Math.abs(ms - this.target) }));
    const ranked = placeRank(stopped, (s) => s.off);
    const results: StopClockResult[] = [];
    for (const { item, place } of ranked) {
      const pl = this.ctx.player(item.id);
      if (!pl) continue;
      const points = clockPoints(item.off, place);
      this.ctx.scores.award(item.id, points);
      if (!this.best || item.off < this.best.off) this.best = { id: item.id, off: item.off };
      results.push({ playerId: item.id, nickname: pl.nickname, color: pl.color, stoppedMs: item.ms, offMs: item.off, place, points });
    }
    for (const pl of this.ctx.players()) {
      if (this.stops.has(pl.id) || !this.eligible.has(pl.id)) continue;
      results.push({ playerId: pl.id, nickname: pl.nickname, color: pl.color, stoppedMs: null, offMs: null, place: null, points: 0 });
    }
    this.results = results;
    this.phase = 'results';
    this.deadline = null;
    this.ctx.sync();
    // Straight on to the next round; the leaderboard is only shown once the game ends.
    this.timer = this.ctx.setTimer(RESULTS_MS, () => this.advance());
  }

  private advance(): void {
    this.ctx.scores.commitRound();
    this.next();
  }

  handleHostAction(type: string): void {
    if (type !== 'skip') return;
    this.ctx.clearTimer(this.timer);
    if (this.phase === 'ready') this.go();
    else if (this.phase === 'running') this.close();
    else this.advance();
  }

  onPlayerConnectionChanged(): void {
    if (this.phase === 'running' && this.allIn()) this.close();
  }

  onPlayerRemoved(playerId: string): void {
    this.eligible.delete(playerId);
    this.stops.delete(playerId);
    if (this.phase === 'running' && this.allIn()) this.close();
  }

  private finish(): void {
    const name = this.best ? this.ctx.player(this.best.id)?.nickname : null;
    this.ctx.finish(this.best && name ? [`Human stopwatch: ${name} (only ${(this.best.off / 1000).toFixed(2)} s off)`] : []);
  }

  hostView(): StopClockHostView {
    return {
      game: 'stop-the-clock',
      phase: this.phase,
      round: this.round,
      totalRounds: this.totalRounds,
      targetMs: this.target,
      visibleMs: this.visibleMs,
      deadline: this.deadline,
      startedAt: this.startedAt,
      stoppedIds: [...this.stops.keys()],
      results: this.results,
      leaderboard: this.ctx.scores.leaderboard(),
      serverNow: this.ctx.now(),
    };
  }

  playerView(playerId: string): StopClockPlayerView {
    const mine = this.results?.find((r) => r.playerId === playerId);
    return {
      game: 'stop-the-clock',
      phase: this.phase,
      round: this.round,
      totalRounds: this.totalRounds,
      targetMs: this.target,
      visibleMs: this.visibleMs,
      deadline: this.deadline,
      startedAt: this.startedAt,
      stopped: this.stops.has(playerId),
      result: this.phase === 'results' ? { stoppedMs: mine?.stoppedMs ?? null, offMs: mine?.offMs ?? null, place: mine?.place ?? null, points: mine?.points ?? 0 } : null,
      score: this.ctx.scores.get(playerId),
      rank: this.ctx.scores.rankOf(playerId),
      serverNow: this.ctx.now(),
    };
  }

  dispose(): void {
    this.ctx.clearTimer(this.timer);
  }
}

export const stopTheClock: GameModule = {
  meta: getGameMeta('stop-the-clock')!,
  inputRateLimit: { perSecond: 3, burst: 6 },
  create: (ctx) => new StopTheClock(ctx),
};
