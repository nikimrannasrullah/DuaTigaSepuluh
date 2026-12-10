import { getGameMeta, type ClosestWinsHostView, type ClosestWinsPhase, type ClosestWinsPlayerView, type ClosestWinsResult } from '@dts/shared';
import type { GameContext, GameInstance, GameModule } from '../../../game-engine/types.js';
import type { QuestionRecord } from '../../../services/content.js';
import { placeRank } from '../../../scoring/scoreboard.js';
import { closestPoints, parseGuess } from './scoring.js';

export const REVEAL_MS = 8000;
export const LEADERBOARD_MS = 5000;

class ClosestWins implements GameInstance {
  private questions: QuestionRecord[] = [];
  private index = -1;
  private phase: ClosestWinsPhase = 'question';
  private deadline: number | null = null;
  private guesses = new Map<string, number>();
  private eligible = new Set<string>();
  private results: ClosestWinsResult[] = [];
  private timer: number | null = null;
  private readonly questionMs: number;
  private bullseyes = new Map<string, number>();

  constructor(private readonly ctx: GameContext) {
    this.questionMs = Number(ctx.settings.questionTime) * 1000;
  }

  async start(): Promise<void> {
    const all = await this.ctx.content.getQuestions({
      game: 'closest-wins',
      language: 'en',
      difficulty: String(this.ctx.settings.difficulty ?? 'mixed'),
      category: 'all',
      count: Number(this.ctx.settings.rounds),
    });
    this.questions = all.filter((q) => q.type === 'numeric' && typeof q.answer === 'number');
    if (this.questions.length === 0) throw new Error('No estimation questions available');
    this.next();
  }

  private get current(): QuestionRecord {
    return this.questions[this.index];
  }

  private next(): void {
    this.index++;
    if (this.index >= this.questions.length) return this.finish();
    this.phase = 'question';
    this.guesses.clear();
    this.results = [];
    this.eligible = new Set(this.ctx.connectedPlayers().map((p) => p.id));
    this.deadline = this.ctx.now() + this.questionMs;
    this.ctx.clearTimer(this.timer);
    this.timer = this.ctx.setTimer(this.questionMs, () => this.close());
    this.ctx.sync();
  }

  handleInput(playerId: string, type: string, payload: unknown): void {
    if (type !== 'guess' || this.phase !== 'question') return;
    const p = (payload ?? {}) as { round?: unknown; value?: unknown };
    if (p.round !== this.index + 1 || this.guesses.has(playerId)) return;
    if (this.deadline === null || this.ctx.now() > this.deadline) return;
    const n = parseGuess(p.value);
    if (n === null) return;
    this.eligible.add(playerId);
    this.guesses.set(playerId, n);
    this.ctx.sync();
    if (this.allIn()) this.close();
  }

  private allIn(): boolean {
    const waiting = [...this.eligible].filter((id) => this.ctx.player(id)?.connected && !this.guesses.has(id));
    return waiting.length === 0 && this.guesses.size > 0;
  }

  private close(): void {
    if (this.phase !== 'question') return;
    this.ctx.clearTimer(this.timer);
    const answer = this.current.answer as number;
    const entries = [...this.guesses.entries()].map(([id, guess]) => ({ id, guess, diff: Math.abs(guess - answer) }));
    this.results = [];
    for (const { item, place } of placeRank(entries, (e) => e.diff)) {
      const player = this.ctx.player(item.id);
      if (!player) continue;
      const { points, exact } = closestPoints(item.guess, answer, place);
      this.ctx.scores.award(item.id, points);
      if (exact) this.bullseyes.set(item.id, (this.bullseyes.get(item.id) ?? 0) + 1);
      this.results.push({ playerId: item.id, nickname: player.nickname, color: player.color, guess: item.guess, diff: item.diff, place, points, exact });
    }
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
    if (this.phase === 'question') this.close();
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
    this.guesses.delete(playerId);
    if (this.phase === 'question' && this.allIn()) this.close();
  }

  private finish(): void {
    const highlights: string[] = [];
    const top = [...this.bullseyes.entries()].sort((a, b) => b[1] - a[1])[0];
    if (top) highlights.push(`Bullseye king: ${this.ctx.player(top[0])?.nickname ?? 'Someone'} (${top[1]} exact answer${top[1] === 1 ? '' : 's'})`);
    this.ctx.finish(highlights);
  }

  private publicQuestion() {
    const q = this.current;
    return { id: q.id, text: q.text, category: q.category, unit: q.unit };
  }

  hostView(): ClosestWinsHostView {
    return {
      game: 'closest-wins',
      phase: this.phase,
      round: this.index + 1,
      totalRounds: this.questions.length,
      question: this.publicQuestion(),
      questionTime: this.questionMs / 1000,
      deadline: this.deadline,
      answeredIds: [...this.guesses.keys()],
      eligibleCount: [...this.eligible].filter((id) => this.ctx.player(id)?.connected || this.guesses.has(id)).length,
      reveal: this.phase === 'question' ? null : { answer: this.current.answer as number, explanation: this.current.explanation, results: this.results },
      leaderboard: this.ctx.scores.leaderboard(),
      serverNow: this.ctx.now(),
    };
  }

  playerView(playerId: string): ClosestWinsPlayerView {
    const mine = this.results.find((r) => r.playerId === playerId);
    return {
      game: 'closest-wins',
      phase: this.phase,
      round: this.index + 1,
      totalRounds: this.questions.length,
      question: this.publicQuestion(),
      deadline: this.deadline,
      myGuess: this.guesses.get(playerId) ?? null,
      result: this.phase === 'question' ? null : { answer: this.current.answer as number, place: mine?.place ?? null, points: mine?.points ?? 0, diff: mine?.diff ?? null },
      score: this.ctx.scores.get(playerId),
      rank: this.ctx.scores.rankOf(playerId),
      serverNow: this.ctx.now(),
    };
  }

  dispose(): void {
    this.ctx.clearTimer(this.timer);
  }
}

export const closestWins: GameModule = {
  meta: getGameMeta('closest-wins')!,
  inputRateLimit: { perSecond: 3, burst: 6 },
  create: (ctx) => new ClosestWins(ctx),
};
