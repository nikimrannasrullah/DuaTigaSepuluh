import { getGameMeta, PATTERN_PADS, type PatternMemoryHostView, type PatternMemoryPhase, type PatternMemoryPlayerView, type PatternMemoryResult } from '@dts/shared';
import type { GameContext, GameInstance, GameModule } from '../../../game-engine/types.js';

export const SHOW_LEAD_MS = 1200;
export const RESULTS_MS = 5000;
export const LEADERBOARD_MS = 4000;
const STEP_MS = { relaxed: 900, normal: 700, fast: 500 } as const;

export function patternPoints(length: number, progress: number, completed: boolean, timeMs: number | null, inputMs: number): number {
  if (!completed) return progress * 20;
  const speed = timeMs === null ? 0 : Math.round(300 * Math.max(0, 1 - timeMs / inputMs));
  return 200 + 50 * length + speed;
}

interface Attempt {
  progress: number;
  completed: boolean;
  failed: boolean;
  timeMs: number | null;
}

class PatternMemory implements GameInstance {
  private round = 0;
  private readonly totalRounds: number;
  private readonly startLength: number;
  private readonly stepMs: number;
  private phase: PatternMemoryPhase = 'show';
  private sequence: number[] = [];
  private showStartsAt: number | null = null;
  private inputStartedAt = 0;
  private inputMs = 0;
  private deadline: number | null = null;
  private attempts = new Map<string, Attempt>();
  private eligible = new Set<string>();
  private results: PatternMemoryResult[] | null = null;
  private timer: number | null = null;
  private longest = new Map<string, number>();

  constructor(private readonly ctx: GameContext) {
    this.totalRounds = Number(ctx.settings.rounds);
    this.startLength = Number(ctx.settings.startLength);
    this.stepMs = STEP_MS[String(ctx.settings.speed) as keyof typeof STEP_MS] ?? STEP_MS.normal;
  }

  start(): void {
    this.next();
  }

  private next(): void {
    this.round++;
    if (this.round > this.totalRounds) return this.finish();
    const length = this.startLength + this.round - 1;
    // Grow the same pattern each round, like the classic toy, so memory builds on memory.
    while (this.sequence.length < length) this.sequence.push(Math.floor(this.ctx.random() * PATTERN_PADS.length));
    this.phase = 'show';
    this.attempts.clear();
    this.results = null;
    this.showStartsAt = this.ctx.now() + SHOW_LEAD_MS;
    const showMs = SHOW_LEAD_MS + length * this.stepMs + 400;
    this.deadline = this.ctx.now() + showMs;
    this.timer = this.ctx.setTimer(showMs, () => this.openInput());
    this.ctx.sync();
  }

  private get length(): number {
    return this.startLength + this.round - 1;
  }

  private openInput(): void {
    this.phase = 'input';
    this.eligible = new Set(this.ctx.connectedPlayers().map((p) => p.id));
    this.inputStartedAt = this.ctx.now();
    this.inputMs = this.length * 900 + 4000;
    this.deadline = this.inputStartedAt + this.inputMs;
    this.timer = this.ctx.setTimer(this.inputMs, () => this.close());
    this.ctx.sync();
  }

  handleInput(playerId: string, type: string, payload: unknown): void {
    if (type !== 'press' || this.phase !== 'input') return;
    const p = (payload ?? {}) as { round?: unknown; step?: unknown; pad?: unknown };
    if (p.round !== this.round) return;
    const pad = p.pad;
    if (typeof pad !== 'number' || !Number.isInteger(pad) || pad < 0 || pad >= PATTERN_PADS.length) return;
    if (this.ctx.now() > this.deadline!) return;
    const a = this.attempts.get(playerId) ?? { progress: 0, completed: false, failed: false, timeMs: null };
    if (a.completed || a.failed) return;
    // Presses carry their step number so a retried message is never counted twice.
    if (p.step !== a.progress) return;
    this.eligible.add(playerId);
    if (pad === this.sequence[a.progress]) {
      a.progress++;
      if (a.progress === this.length) {
        a.completed = true;
        a.timeMs = this.ctx.now() - this.inputStartedAt;
      }
    } else {
      a.failed = true;
    }
    this.attempts.set(playerId, a);
    this.ctx.sync();
    if (this.allDone()) this.close();
  }

  private allDone(): boolean {
    const waiting = [...this.eligible].filter((id) => {
      const a = this.attempts.get(id);
      return this.ctx.player(id)?.connected && !(a?.completed || a?.failed);
    });
    return waiting.length === 0 && this.attempts.size > 0;
  }

  private close(): void {
    if (this.phase !== 'input') return;
    this.ctx.clearTimer(this.timer);
    this.results = [];
    for (const pl of this.ctx.players()) {
      if (!this.eligible.has(pl.id)) continue;
      const a = this.attempts.get(pl.id) ?? { progress: 0, completed: false, failed: false, timeMs: null };
      const points = patternPoints(this.length, a.progress, a.completed, a.timeMs, this.inputMs);
      this.ctx.scores.award(pl.id, points);
      if (a.completed) this.longest.set(pl.id, Math.max(this.longest.get(pl.id) ?? 0, this.length));
      this.results.push({ playerId: pl.id, nickname: pl.nickname, color: pl.color, progress: a.progress, completed: a.completed, timeMs: a.timeMs, points });
    }
    this.results.sort((x, y) => y.points - x.points);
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
    this.ctx.clearTimer(this.timer);
    if (this.phase === 'show') this.openInput();
    else if (this.phase === 'input') this.close();
    else {
      this.ctx.scores.commitRound();
      this.next();
    }
  }

  onPlayerConnectionChanged(): void {
    if (this.phase === 'input' && this.allDone()) this.close();
  }

  onPlayerRemoved(playerId: string): void {
    this.eligible.delete(playerId);
    this.attempts.delete(playerId);
    if (this.phase === 'input' && this.allDone()) this.close();
  }

  private finish(): void {
    const top = [...this.longest.entries()].sort((a, b) => b[1] - a[1])[0];
    this.ctx.finish(top ? [`Longest pattern: ${this.ctx.player(top[0])?.nickname ?? 'Someone'} (${top[1]} steps)`] : []);
  }

  /** The pattern is public while it plays (everyone watches it) and after the round, but hidden while people answer. */
  private visibleSequence(): number[] | null {
    return this.phase === 'input' ? null : this.sequence.slice(0, this.length);
  }

  hostView(): PatternMemoryHostView {
    return {
      game: 'pattern-memory',
      phase: this.phase,
      round: this.round,
      totalRounds: this.totalRounds,
      length: this.length,
      sequence: this.visibleSequence(),
      showStartsAt: this.showStartsAt,
      stepMs: this.stepMs,
      deadline: this.deadline,
      progress: [...this.attempts.entries()].map(([playerId, a]) => ({ playerId, progress: a.progress, completed: a.completed, failed: a.failed })),
      results: this.results,
      leaderboard: this.ctx.scores.leaderboard(),
      serverNow: this.ctx.now(),
    };
  }

  playerView(playerId: string): PatternMemoryPlayerView {
    const a = this.attempts.get(playerId);
    const mine = this.results?.find((r) => r.playerId === playerId);
    return {
      game: 'pattern-memory',
      phase: this.phase,
      round: this.round,
      totalRounds: this.totalRounds,
      length: this.length,
      sequence: this.visibleSequence(),
      showStartsAt: this.showStartsAt,
      stepMs: this.stepMs,
      deadline: this.deadline,
      progress: a?.progress ?? 0,
      status: a?.completed ? 'completed' : a?.failed ? 'failed' : 'playing',
      result: mine ? { progress: mine.progress, completed: mine.completed, points: mine.points } : null,
      score: this.ctx.scores.get(playerId),
      rank: this.ctx.scores.rankOf(playerId),
      serverNow: this.ctx.now(),
    };
  }

  dispose(): void {
    this.ctx.clearTimer(this.timer);
  }
}

export const patternMemory: GameModule = {
  meta: getGameMeta('pattern-memory')!,
  inputRateLimit: { perSecond: 12, burst: 20 },
  create: (ctx) => new PatternMemory(ctx),
};
