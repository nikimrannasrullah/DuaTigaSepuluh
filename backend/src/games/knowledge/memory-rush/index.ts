import { getGameMeta, type MemoryRushHostView, type MemoryRushPhase, type MemoryRushPlayerView, type MemoryRushReveal } from '@dts/shared';
import type { GameContext, GameInstance, GameModule } from '../../../game-engine/types.js';
import { speedScore } from '../brain-battle/scoring.js';
import { buildChallenge, itemCount, kindForRound, type BuiltChallenge } from './challenges.js';

export const ANSWER_MS = 12000;
export const REVEAL_MS = 5000;
export const LEADERBOARD_MS = 4000;

/** Memorise time grows a little with the number of items (and sequences get a beat per item). */
export function memoriseMs(c: BuiltChallenge): number {
  return c.kind === 'order' ? 900 * c.items.length + 1200 : 3500 + 350 * c.items.length;
}

class MemoryRush implements GameInstance {
  private round = 0;
  private readonly totalRounds: number;
  private phase: MemoryRushPhase = 'memorise';
  private challenge!: BuiltChallenge;
  private memoMs = 0;
  private deadline: number | null = null;
  private questionAt = 0;
  private answers = new Map<string, { choice: number; points: number }>();
  private eligible = new Set<string>();
  private reveal: MemoryRushReveal | null = null;
  private timer: number | null = null;
  private correctCount = new Map<string, number>();
  private readonly kindOffset: number;

  constructor(private readonly ctx: GameContext) {
    this.totalRounds = Number(ctx.settings.rounds);
    this.kindOffset = Math.floor(ctx.random() * 4);
  }

  start(): void {
    this.next();
  }

  private next(): void {
    this.round++;
    if (this.round > this.totalRounds) return this.finish();
    const n = itemCount(String(this.ctx.settings.difficulty ?? 'mixed'), this.round, this.totalRounds);
    this.challenge = buildChallenge(kindForRound(this.round, this.kindOffset), n, this.ctx.random);
    this.phase = 'memorise';
    this.answers.clear();
    this.reveal = null;
    this.memoMs = memoriseMs(this.challenge);
    this.deadline = this.ctx.now() + this.memoMs;
    this.timer = this.ctx.setTimer(this.memoMs, () => this.ask());
    this.ctx.sync();
  }

  private ask(): void {
    this.phase = 'question';
    this.eligible = new Set(this.ctx.connectedPlayers().map((p) => p.id));
    this.questionAt = this.ctx.now();
    this.deadline = this.questionAt + ANSWER_MS;
    this.timer = this.ctx.setTimer(ANSWER_MS, () => this.close());
    this.ctx.sync();
  }

  handleInput(playerId: string, type: string, payload: unknown): void {
    if (type !== 'answer' || this.phase !== 'question') return;
    const p = (payload ?? {}) as { round?: unknown; choice?: unknown };
    if (p.round !== this.round || this.answers.has(playerId)) return;
    const choice = p.choice;
    if (typeof choice !== 'number' || !Number.isInteger(choice) || choice < 0 || choice >= this.challenge.choices.length) return;
    const now = this.ctx.now();
    if (this.deadline === null || now > this.deadline) return;
    const correct = choice === this.challenge.correctIndex;
    this.eligible.add(playerId);
    this.answers.set(playerId, { choice, points: correct ? speedScore(this.deadline - now, ANSWER_MS) : 0 });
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
    const distribution = new Array(this.challenge.choices.length).fill(0);
    const results: MemoryRushReveal['results'] = [];
    for (const player of this.ctx.players()) {
      const a = this.answers.get(player.id);
      if (a) distribution[a.choice]++;
      if (!a && !this.eligible.has(player.id)) continue;
      const correct = !!a && a.choice === this.challenge.correctIndex;
      if (correct) {
        this.ctx.scores.award(player.id, a!.points);
        this.correctCount.set(player.id, (this.correctCount.get(player.id) ?? 0) + 1);
      }
      results.push({ playerId: player.id, nickname: player.nickname, color: player.color, correct, points: correct ? a!.points : 0 });
    }
    results.sort((a, b) => b.points - a.points);
    this.reveal = { correctIndex: this.challenge.correctIndex, distribution, results };
    this.phase = 'reveal';
    this.deadline = null;
    this.ctx.sync();
    this.timer = this.ctx.setTimer(REVEAL_MS, () => this.showLeaderboard());
  }

  private showLeaderboard(): void {
    this.phase = 'leaderboard';
    this.ctx.sync();
    this.timer = this.ctx.setTimer(LEADERBOARD_MS, () => {
      this.ctx.scores.commitRound();
      this.next();
    });
  }

  handleHostAction(type: string): void {
    if (type !== 'skip') return;
    this.ctx.clearTimer(this.timer);
    if (this.phase === 'memorise') this.ask();
    else if (this.phase === 'question') this.close();
    else if (this.phase === 'reveal') this.showLeaderboard();
    else {
      this.ctx.scores.commitRound();
      this.next();
    }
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
    const best = [...this.correctCount.entries()].sort((a, b) => b[1] - a[1])[0];
    this.ctx.finish(best ? [`Sharpest memory: ${this.ctx.player(best[0])?.nickname ?? 'Someone'} (${best[1]}/${this.totalRounds} correct)`] : []);
  }

  /** Items are visible while memorising and again after the reveal, never while the question is open. */
  private visibleItems() {
    return this.phase === 'question' ? null : this.challenge.items;
  }

  hostView(): MemoryRushHostView {
    const asked = this.phase !== 'memorise';
    return {
      game: 'memory-rush',
      phase: this.phase,
      round: this.round,
      totalRounds: this.totalRounds,
      kind: this.challenge.kind,
      items: this.visibleItems(),
      question: asked ? this.challenge.question : null,
      choices: asked ? this.challenge.choices : null,
      memoriseTime: this.memoMs / 1000,
      answerTime: ANSWER_MS / 1000,
      deadline: this.deadline,
      answeredIds: [...this.answers.keys()],
      eligibleCount: [...this.eligible].filter((id) => this.ctx.player(id)?.connected || this.answers.has(id)).length,
      reveal: this.phase === 'reveal' || this.phase === 'leaderboard' ? this.reveal : null,
      leaderboard: this.ctx.scores.leaderboard(),
      serverNow: this.ctx.now(),
    };
  }

  playerView(playerId: string): MemoryRushPlayerView {
    const asked = this.phase !== 'memorise';
    const a = this.answers.get(playerId);
    const revealed = this.phase === 'reveal' || this.phase === 'leaderboard';
    const correct = !!a && a.choice === this.challenge.correctIndex;
    return {
      game: 'memory-rush',
      phase: this.phase,
      round: this.round,
      totalRounds: this.totalRounds,
      kind: this.challenge.kind,
      items: this.visibleItems(),
      question: asked ? this.challenge.question : null,
      choices: asked ? this.challenge.choices : null,
      deadline: this.deadline,
      answered: !!a,
      myChoice: a?.choice ?? null,
      result: revealed ? { correct, points: correct ? a!.points : 0, correctText: this.challenge.choices[this.challenge.correctIndex] } : null,
      score: this.ctx.scores.get(playerId),
      rank: this.ctx.scores.rankOf(playerId),
      serverNow: this.ctx.now(),
    };
  }

  dispose(): void {
    this.ctx.clearTimer(this.timer);
  }
}

export const memoryRush: GameModule = {
  meta: getGameMeta('memory-rush')!,
  inputRateLimit: { perSecond: 3, burst: 6 },
  create: (ctx) => new MemoryRush(ctx),
};
