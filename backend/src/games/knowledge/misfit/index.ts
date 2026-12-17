import { getGameMeta, type MisfitHostView, type MisfitPhase, type MisfitPlayerView, type MisfitReveal } from '@dts/shared';
import type { GameContext, GameInstance, GameModule } from '../../../game-engine/types.js';
import { speedScore } from '../brain-battle/scoring.js';
import { drawFresh, shuffle } from '../../common/random.js';
import { MISFIT_SETS, type MisfitSet } from './sets.js';

export const REVEAL_MS = 6000;

interface Round {
  items: string[];
  correctIndex: number;
  reason: string;
}

/** Shuffle the odd one in among the others so it can land in any position. */
export function buildRound(set: MisfitSet, random: () => number): Round {
  const items = shuffle([set.odd, ...set.others], random);
  return { items, correctIndex: items.indexOf(set.odd), reason: set.reason };
}

class Misfit implements GameInstance {
  private round = 0;
  private readonly totalRounds: number;
  private readonly answerMs: number;
  private readonly rounds: Round[];
  private phase: MisfitPhase = 'question';
  private deadline: number | null = null;
  private answers = new Map<string, { choice: number; points: number }>();
  private eligible = new Set<string>();
  private reveal: MisfitReveal | null = null;
  private timer: number | null = null;
  private streak = new Map<string, number>();
  private bestStreak: { id: string; n: number } | null = null;

  constructor(private readonly ctx: GameContext) {
    this.totalRounds = Number(ctx.settings.rounds);
    this.answerMs = Number(ctx.settings.questionTime) * 1000;
    this.rounds = drawFresh(MISFIT_SETS, this.totalRounds, ctx.random, ctx.roomCode, 'misfit').map((s) => buildRound(s, ctx.random));
  }

  private get current(): Round | undefined {
    return this.rounds[this.round - 1];
  }

  start(): void {
    this.next();
  }

  private next(): void {
    this.round++;
    if (this.round > this.totalRounds) return this.finish();
    this.phase = 'question';
    this.answers.clear();
    this.reveal = null;
    this.eligible = new Set(this.ctx.connectedPlayers().map((p) => p.id));
    this.deadline = this.ctx.now() + this.answerMs;
    this.timer = this.ctx.setTimer(this.answerMs, () => this.close());
    this.ctx.sync();
  }

  handleInput(playerId: string, type: string, payload: unknown): void {
    if (type !== 'answer' || this.phase !== 'question') return;
    const p = (payload ?? {}) as { round?: unknown; choice?: unknown };
    if (p.round !== this.round || this.answers.has(playerId)) return;
    const choice = p.choice;
    if (typeof choice !== 'number' || !Number.isInteger(choice) || choice < 0 || choice >= this.current!.items.length) return;
    const now = this.ctx.now();
    if (this.deadline === null || now > this.deadline) return;
    const correct = choice === this.current!.correctIndex;
    this.eligible.add(playerId);
    this.answers.set(playerId, { choice, points: correct ? speedScore(this.deadline - now, this.answerMs) : 0 });
    this.ctx.sync();
    if (this.allIn()) this.close();
  }

  private allIn(): boolean {
    const waiting = [...this.eligible].filter((id) => this.ctx.player(id)?.connected && !this.answers.has(id));
    return waiting.length === 0 && this.answers.size > 0;
  }

  private close(): void {
    if (this.phase !== 'question') return;
    this.ctx.clearTimer(this.timer);
    const distribution = new Array(this.current!.items.length).fill(0);
    const results: MisfitReveal['results'] = [];
    for (const player of this.ctx.players()) {
      const a = this.answers.get(player.id);
      if (a) distribution[a.choice]++;
      if (!a && !this.eligible.has(player.id)) continue;
      const correct = !!a && a.choice === this.current!.correctIndex;
      const s = correct ? (this.streak.get(player.id) ?? 0) + 1 : 0;
      this.streak.set(player.id, s);
      if (correct) {
        this.ctx.scores.award(player.id, a!.points);
        if (!this.bestStreak || s > this.bestStreak.n) this.bestStreak = { id: player.id, n: s };
      }
      results.push({ playerId: player.id, nickname: player.nickname, color: player.color, correct, points: correct ? a!.points : 0 });
    }
    results.sort((a, b) => b.points - a.points);
    this.reveal = { correctIndex: this.current!.correctIndex, reason: this.current!.reason, distribution, results };
    this.phase = 'reveal';
    this.deadline = null;
    this.ctx.sync();
    // Straight on to the next round; the leaderboard is only shown once the game ends.
    this.timer = this.ctx.setTimer(REVEAL_MS, () => this.advance());
  }

  private advance(): void {
    this.ctx.scores.commitRound();
    this.next();
  }

  handleHostAction(type: string): void {
    if (type !== 'skip') return;
    this.ctx.clearTimer(this.timer);
    if (this.phase === 'question') this.close();
    else this.advance();
  }

  onPlayerConnectionChanged(): void {
    if (this.phase === 'question' && this.allIn()) this.close();
  }

  onPlayerRemoved(playerId: string): void {
    this.eligible.delete(playerId);
    this.answers.delete(playerId);
    if (this.phase === 'question' && this.allIn()) this.close();
  }

  private finish(): void {
    const name = this.bestStreak ? this.ctx.player(this.bestStreak.id)?.nickname : null;
    this.ctx.finish(this.bestStreak && name && this.bestStreak.n >= 2 ? [`Sharpest eye: ${name} (${this.bestStreak.n} right in a row)`] : []);
  }

  hostView(): MisfitHostView {
    return {
      game: 'misfit',
      phase: this.phase,
      round: this.round,
      totalRounds: this.totalRounds,
      items: this.current?.items ?? [],
      questionTime: this.answerMs / 1000,
      deadline: this.deadline,
      answeredIds: [...this.answers.keys()],
      eligibleCount: [...this.eligible].filter((id) => this.ctx.player(id)?.connected || this.answers.has(id)).length,
      reveal: this.phase === 'reveal' ? this.reveal : null,
      leaderboard: this.ctx.scores.leaderboard(),
      serverNow: this.ctx.now(),
    };
  }

  playerView(playerId: string): MisfitPlayerView {
    const a = this.answers.get(playerId);
    const revealed = this.phase === 'reveal';
    const correct = !!a && a.choice === this.current?.correctIndex;
    return {
      game: 'misfit',
      phase: this.phase,
      round: this.round,
      totalRounds: this.totalRounds,
      items: this.current?.items ?? [],
      deadline: this.deadline,
      myChoice: a?.choice ?? null,
      result: revealed ? { correct, points: correct ? a!.points : 0, correctText: this.current!.items[this.current!.correctIndex], reason: this.current!.reason } : null,
      score: this.ctx.scores.get(playerId),
      rank: this.ctx.scores.rankOf(playerId),
      serverNow: this.ctx.now(),
    };
  }

  dispose(): void {
    this.ctx.clearTimer(this.timer);
  }
}

export const misfit: GameModule = {
  meta: getGameMeta('misfit')!,
  inputRateLimit: { perSecond: 3, burst: 6 },
  create: (ctx) => new Misfit(ctx),
};
