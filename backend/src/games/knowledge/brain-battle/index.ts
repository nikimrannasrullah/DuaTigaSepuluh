import {
  getGameMeta,
  type BrainBattleHostView,
  type BrainBattlePhase,
  type BrainBattlePlayerView,
  type BrainBattleReveal,
  type PublicQuestion,
} from '@dts/shared';
import type { GameContext, GameInstance, GameModule } from '../../../game-engine/types.js';
import { shuffle, type QuestionRecord } from '../../../services/content.js';
import { checkAnswer, correctAnswerText, speedScore } from './scoring.js';

/** The reveal also shows the scoreboard, so it stays up a little longer. */
export const REVEAL_MS = 9000;

interface Submission {
  correct: boolean;
  display: string;
  choice?: number;
  points: number;
  timeMs: number;
}

export function toPublicQuestion(q: QuestionRecord): PublicQuestion {
  return {
    id: q.id,
    type: q.type,
    text: q.text,
    category: q.category,
    difficulty: q.difficulty,
    choices: q.type === 'multiple_choice' ? q.choices : q.type === 'true_false' ? ['True', 'False'] : undefined,
    unit: q.unit,
  };
}

/**
 * Give each game its own random answer order so the correct answer isn't stuck in one slot.
 * True/false questions become two shuffled choices, so "True" isn't always the first button either.
 */
export function shuffleChoices(q: QuestionRecord, random: () => number): QuestionRecord {
  if (q.type === 'multiple_choice' && q.choices) {
    const order = shuffle(q.choices.map((_, i) => i), random);
    return { ...q, choices: order.map((i) => q.choices![i]), answer: order.indexOf(q.answer as number) };
  }
  if (q.type === 'true_false') {
    const choices = shuffle(['True', 'False'], random);
    return { ...q, type: 'multiple_choice', choices, answer: choices.indexOf(q.answer ? 'True' : 'False') };
  }
  return q;
}

class BrainBattle implements GameInstance {
  private questions: QuestionRecord[] = [];
  private index = -1;
  private phase: BrainBattlePhase = 'question';
  private startedAt = 0;
  private deadline: number | null = null;
  private submissions = new Map<string, Submission>();
  /** Players allowed to answer the current question (connected when it opened, plus late joiners). */
  private eligible = new Set<string>();
  private reveal: BrainBattleReveal | null = null;
  private timer: number | null = null;
  private readonly questionMs: number;
  private stats = new Map<string, { correct: number; fastest: number | null }>();

  constructor(private readonly ctx: GameContext) {
    this.questionMs = Number(ctx.settings.questionTime) * 1000;
  }

  async start(): Promise<void> {
    const rounds = Number(this.ctx.settings.rounds);
    this.questions = await this.ctx.content.getQuestions({
      game: 'brain-battle',
      language: String(this.ctx.settings.language ?? 'en'),
      difficulty: String(this.ctx.settings.difficulty ?? 'mixed'),
      category: String(this.ctx.settings.category ?? 'all'),
      count: rounds,
    });
    if (this.questions.length === 0) throw new Error('No questions available');
    this.questions = this.questions.map((q) => shuffleChoices(q, () => this.ctx.random()));
    this.nextQuestion();
  }

  private get current(): QuestionRecord {
    return this.questions[this.index];
  }

  private nextQuestion(): void {
    this.index++;
    if (this.index >= this.questions.length) {
      this.finish();
      return;
    }
    this.phase = 'question';
    this.submissions.clear();
    this.reveal = null;
    this.eligible = new Set(this.ctx.connectedPlayers().map((p) => p.id));
    this.startedAt = this.ctx.now();
    this.deadline = this.startedAt + this.questionMs;
    this.ctx.clearTimer(this.timer);
    this.timer = this.ctx.setTimer(this.questionMs, () => this.closeQuestion());
    this.ctx.sync();
  }

  handleInput(playerId: string, type: string, payload: unknown): void {
    if (type !== 'answer' || this.phase !== 'question') return;
    const p = (payload ?? {}) as { round?: unknown; choice?: unknown; value?: unknown };
    if (p.round !== this.index + 1) return; // stale answer from a previous question
    if (this.submissions.has(playerId)) return; // answers lock after the first submission
    const now = this.ctx.now();
    if (this.deadline === null || now > this.deadline) return;
    const checked = checkAnswer(this.current, {
      choice: typeof p.choice === 'number' ? p.choice : undefined,
      value: typeof p.value === 'string' ? p.value.slice(0, 80) : undefined,
    });
    if (!checked) return;
    const remaining = this.deadline - now;
    this.eligible.add(playerId);
    this.submissions.set(playerId, {
      correct: checked.correct,
      display: checked.display,
      choice: typeof p.choice === 'number' ? p.choice : undefined,
      points: checked.correct ? speedScore(remaining, this.questionMs) : 0,
      timeMs: now - this.startedAt,
    });
    this.ctx.sync();
    if (this.allAnswered()) this.closeQuestion();
  }

  private allAnswered(): boolean {
    const waitingOn = [...this.eligible].filter((id) => this.ctx.player(id)?.connected && !this.submissions.has(id));
    return waitingOn.length === 0 && this.submissions.size > 0;
  }

  private closeQuestion(): void {
    if (this.phase !== 'question') return;
    this.ctx.clearTimer(this.timer);
    const q = this.current;
    const results: BrainBattleReveal['results'] = [];
    for (const player of this.ctx.players()) {
      const s = this.submissions.get(player.id);
      if (s?.correct) this.ctx.scores.award(player.id, s.points);
      const st = this.stats.get(player.id) ?? { correct: 0, fastest: null };
      if (s?.correct) {
        st.correct++;
        st.fastest = st.fastest === null ? s.timeMs : Math.min(st.fastest, s.timeMs);
      }
      this.stats.set(player.id, st);
      if (s || this.eligible.has(player.id)) {
        results.push({
          playerId: player.id,
          nickname: player.nickname,
          color: player.color,
          answerText: s?.display ?? null,
          correct: !!s?.correct,
          points: s?.points ?? 0,
          timeMs: s?.timeMs ?? null,
        });
      }
    }
    results.sort((a, b) => b.points - a.points || (a.timeMs ?? 1e9) - (b.timeMs ?? 1e9));
    let distribution: number[] | undefined;
    const choiceCount = q.type === 'multiple_choice' ? q.choices!.length : q.type === 'true_false' ? 2 : 0;
    if (choiceCount) {
      distribution = new Array(choiceCount).fill(0);
      for (const s of this.submissions.values()) if (s.choice !== undefined) distribution[s.choice]++;
    }
    this.reveal = {
      correctText: correctAnswerText(q),
      correctIndex: q.type === 'multiple_choice' ? (q.answer as number) : q.type === 'true_false' ? (q.answer ? 0 : 1) : undefined,
      explanation: q.explanation,
      distribution,
      results,
    };
    this.phase = 'reveal';
    this.deadline = null;
    this.ctx.sync();
    this.timer = this.ctx.setTimer(REVEAL_MS, () => this.advance());
  }

  /** Straight on to the next question; the leaderboard is only shown once the game ends. */
  private advance(): void {
    this.ctx.scores.commitRound();
    this.nextQuestion();
  }

  handleHostAction(type: string): void {
    // Host can skip ahead (e.g. if a question is confusing or everyone left).
    if (type !== 'skip') return;
    if (this.phase === 'question') this.closeQuestion();
    else if (this.phase === 'reveal') {
      this.ctx.clearTimer(this.timer);
      this.advance();
    } else {
      this.ctx.clearTimer(this.timer);
      this.ctx.scores.commitRound();
      this.nextQuestion();
    }
  }

  onPlayerConnectionChanged(): void {
    if (this.phase === 'question' && this.allAnswered()) this.closeQuestion();
  }

  onPlayerRemoved(playerId: string): void {
    this.eligible.delete(playerId);
    this.submissions.delete(playerId);
    if (this.phase === 'question' && this.allAnswered()) this.closeQuestion();
  }

  private finish(): void {
    const best = [...this.stats.entries()]
      .filter(([, s]) => s.fastest !== null)
      .sort((a, b) => a[1].fastest! - b[1].fastest!)[0];
    const most = [...this.stats.entries()].sort((a, b) => b[1].correct - a[1].correct)[0];
    const highlights: string[] = [];
    const name = (id: string) => this.ctx.player(id)?.nickname ?? 'Someone';
    if (most && most[1].correct > 0) highlights.push(`Most correct: ${name(most[0])} (${most[1].correct}/${this.questions.length})`);
    if (best) highlights.push(`Fastest correct answer: ${name(best[0])} (${(best[1].fastest! / 1000).toFixed(2)} s)`);
    this.ctx.finish(highlights);
  }

  hostView(): BrainBattleHostView {
    return {
      game: 'brain-battle',
      phase: this.phase,
      round: this.index + 1,
      totalRounds: this.questions.length,
      question: toPublicQuestion(this.current),
      questionTime: this.questionMs / 1000,
      deadline: this.deadline,
      answeredIds: [...this.submissions.keys()],
      eligibleCount: [...this.eligible].filter((id) => this.ctx.player(id)?.connected || this.submissions.has(id)).length,
      reveal: this.phase === 'question' ? null : this.reveal,
      leaderboard: this.ctx.scores.leaderboard(),
      serverNow: this.ctx.now(),
    };
  }

  playerView(playerId: string): BrainBattlePlayerView {
    const s = this.submissions.get(playerId);
    const revealed = this.phase !== 'question' && this.reveal;
    return {
      game: 'brain-battle',
      phase: this.phase,
      round: this.index + 1,
      totalRounds: this.questions.length,
      question: toPublicQuestion(this.current),
      deadline: this.deadline,
      answered: !!s,
      myAnswerText: s?.display ?? null,
      result: revealed ? { correct: !!s?.correct, points: s?.points ?? 0, correctText: this.reveal!.correctText } : null,
      score: this.ctx.scores.get(playerId),
      rank: this.ctx.scores.rankOf(playerId),
      serverNow: this.ctx.now(),
    };
  }

  dispose(): void {
    this.ctx.clearTimer(this.timer);
  }
}

export const brainBattle: GameModule = {
  meta: getGameMeta('brain-battle')!,
  inputRateLimit: { perSecond: 3, burst: 6 },
  create: (ctx) => new BrainBattle(ctx),
};
