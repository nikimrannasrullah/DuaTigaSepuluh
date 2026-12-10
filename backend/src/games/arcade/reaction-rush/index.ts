import { getGameMeta, type ReactionHostView, type ReactionPhase, type ReactionPlayerView, type ReactionResult } from '@dts/shared';
import type { GameContext, GameInstance, GameModule } from '../../../game-engine/types.js';
import { MIN_HUMAN_MS, reactionTime, roundPoints } from './scoring.js';

export const MIN_DELAY_MS = 2000;
export const MAX_DELAY_MS = 5500;
export const TAP_WINDOW_MS = 2500;
export const RESULTS_MS = 4500;
export const LEADERBOARD_MS = 3500;

interface Tap {
  falseStart: boolean;
  timeMs: number | null;
}

class ReactionRush implements GameInstance {
  private round = 0;
  private readonly totalRounds: number;
  private readonly penalty: number;
  private phase: ReactionPhase = 'ready';
  private goAt: number | null = null;
  private taps = new Map<string, Tap>();
  private eligible = new Set<string>();
  private results: ReactionResult[] | null = null;
  private timer: number | null = null;
  private best: { id: string; ms: number } | null = null;
  private falseStarts = new Map<string, number>();

  constructor(private readonly ctx: GameContext) {
    this.totalRounds = Number(ctx.settings.rounds);
    this.penalty = Number(ctx.settings.falseStartPenalty);
  }

  start(): void {
    this.nextRound();
  }

  private nextRound(): void {
    this.ctx.clearTimer(this.timer);
    if (this.round >= this.totalRounds) return this.finish();
    this.round++;
    this.phase = 'ready';
    this.goAt = null;
    this.taps.clear();
    this.results = null;
    this.eligible = new Set(this.ctx.connectedPlayers().map((p) => p.id));
    // The delay lives only on the server, so nobody can predict GO from client data.
    const delay = MIN_DELAY_MS + Math.floor(this.ctx.random() * (MAX_DELAY_MS - MIN_DELAY_MS));
    this.timer = this.ctx.setTimer(delay, () => this.go());
    this.ctx.sync();
  }

  private go(): void {
    this.phase = 'go';
    this.goAt = this.ctx.now();
    this.timer = this.ctx.setTimer(TAP_WINDOW_MS, () => this.closeRound());
    this.ctx.sync();
    if (this.allDone()) this.closeRound();
  }

  handleInput(playerId: string, type: string, payload: unknown): void {
    if (type !== 'tap') return;
    const p = (payload ?? {}) as { round?: unknown; early?: unknown; clientMs?: unknown };
    if (p.round !== this.round || this.taps.has(playerId)) return;
    if (this.phase === 'ready') {
      this.taps.set(playerId, { falseStart: true, timeMs: null });
    } else if (this.phase === 'go' && this.goAt !== null) {
      if (p.early === true) {
        this.taps.set(playerId, { falseStart: true, timeMs: null });
      } else {
        const ms = reactionTime(this.goAt, this.ctx.now(), p.clientMs, this.ctx.latency(playerId));
        this.taps.set(playerId, ms < MIN_HUMAN_MS ? { falseStart: true, timeMs: null } : { falseStart: false, timeMs: ms });
      }
    } else {
      return;
    }
    this.eligible.add(playerId);
    this.ctx.sync();
    if (this.phase === 'go' && this.allDone()) this.closeRound();
  }

  private allDone(): boolean {
    return [...this.eligible].every((id) => this.taps.has(id) || !this.ctx.player(id)?.connected);
  }

  private closeRound(): void {
    if (this.phase !== 'go') return;
    this.ctx.clearTimer(this.timer);
    const valid = [...this.taps.entries()].filter(([, t]) => !t.falseStart && t.timeMs !== null);
    const points = roundPoints(valid, ([, t]) => t.timeMs!);
    const results: ReactionResult[] = [];
    for (const player of this.ctx.players()) {
      const tap = this.taps.get(player.id);
      if (!tap && !this.eligible.has(player.id)) continue;
      let pts = 0;
      let rank: number | null = null;
      if (tap?.falseStart) {
        pts = this.ctx.scores.award(player.id, -this.penalty);
        this.falseStarts.set(player.id, (this.falseStarts.get(player.id) ?? 0) + 1);
      } else if (tap) {
        const entry = valid.find(([id]) => id === player.id)!;
        const r = points.get(entry)!;
        pts = this.ctx.scores.award(player.id, r.points);
        rank = r.place;
        if (!this.best || tap.timeMs! < this.best.ms) this.best = { id: player.id, ms: tap.timeMs! };
      }
      results.push({ playerId: player.id, nickname: player.nickname, color: player.color, timeMs: tap?.timeMs ?? null, falseStart: !!tap?.falseStart, points: pts, rank });
    }
    results.sort((a, b) => (a.rank ?? 999) - (b.rank ?? 999) || Number(a.falseStart) - Number(b.falseStart));
    this.results = results;
    this.phase = 'results';
    this.ctx.sync();
    this.timer = this.ctx.setTimer(RESULTS_MS, () => {
      this.phase = 'leaderboard';
      this.ctx.sync();
      this.timer = this.ctx.setTimer(LEADERBOARD_MS, () => {
        this.ctx.scores.commitRound();
        this.nextRound();
      });
    });
  }

  handleHostAction(type: string): void {
    if (type === 'skip' && this.phase === 'go') this.closeRound();
  }

  onPlayerConnectionChanged(): void {
    if (this.phase === 'go' && this.allDone()) this.closeRound();
  }

  onPlayerRemoved(playerId: string): void {
    this.eligible.delete(playerId);
    this.taps.delete(playerId);
    if (this.phase === 'go' && this.allDone()) this.closeRound();
  }

  private finish(): void {
    const highlights: string[] = [];
    if (this.best) highlights.push(`Fastest reaction: ${this.ctx.player(this.best.id)?.nickname ?? 'Someone'} (${this.best.ms} ms)`);
    const jumpy = [...this.falseStarts.entries()].sort((a, b) => b[1] - a[1])[0];
    if (jumpy) highlights.push(`Jumpiest fingers: ${this.ctx.player(jumpy[0])?.nickname ?? 'Someone'} (${jumpy[1]} false start${jumpy[1] === 1 ? '' : 's'})`);
    this.ctx.finish(highlights);
  }

  hostView(): ReactionHostView {
    const tapped = [...this.taps.entries()];
    return {
      game: 'reaction-rush',
      phase: this.phase,
      round: this.round,
      totalRounds: this.totalRounds,
      tappedIds: tapped.filter(([, t]) => !t.falseStart).map(([id]) => id),
      falseStartIds: tapped.filter(([, t]) => t.falseStart).map(([id]) => id),
      eligibleCount: this.eligible.size,
      results: this.phase === 'results' || this.phase === 'leaderboard' ? this.results : null,
      leaderboard: this.ctx.scores.leaderboard(),
      serverNow: this.ctx.now(),
    };
  }

  playerView(playerId: string): ReactionPlayerView {
    const tap = this.taps.get(playerId);
    const mine = this.results?.find((r) => r.playerId === playerId);
    let status: ReactionPlayerView['status'] = this.phase === 'go' ? 'go' : 'waiting';
    if (tap?.falseStart) status = 'false_start';
    else if (tap) status = 'tapped';
    else if (this.phase === 'results' || this.phase === 'leaderboard') status = this.eligible.has(playerId) ? 'missed' : 'waiting';
    return {
      game: 'reaction-rush',
      phase: this.phase,
      round: this.round,
      totalRounds: this.totalRounds,
      status,
      // Your own time is shown only once the round closes, so it cannot hint at others' timing.
      timeMs: this.phase === 'results' || this.phase === 'leaderboard' ? tap?.timeMs ?? null : null,
      points: mine?.points ?? 0,
      rank: mine?.rank ?? null,
      score: this.ctx.scores.get(playerId),
      serverNow: this.ctx.now(),
    };
  }

  dispose(): void {
    this.ctx.clearTimer(this.timer);
  }
}

export const reactionRush: GameModule = {
  meta: getGameMeta('reaction-rush')!,
  inputRateLimit: { perSecond: 6, burst: 10 },
  create: (ctx) => new ReactionRush(ctx),
};
