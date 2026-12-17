import { getGameMeta, type EmojiDecodeHostView, type EmojiDecodePhase, type EmojiDecodePlayerView, type EmojiDecodeResult, type EmojiPuzzlePublic } from '@dts/shared';
import type { GameContext, GameInstance, GameModule } from '../../../game-engine/types.js';
import { pickFresh, shuffleWith } from '../../../services/fresh.js';
import { speedScore } from '../brain-battle/scoring.js';
import { EMOJI_PUZZLES, type EmojiPuzzleRow } from './puzzles.js';

export const REVEAL_MS = 7000;
export const CHOICES = 4;

interface Puzzle extends EmojiPuzzlePublic {
  correctIndex: number;
}

const idOf = (r: EmojiPuzzleRow) => `${r[0]}:${r[2]}`;

/** Build a 4-choice puzzle: the answer plus three other answers from the same category. */
export function buildPuzzle(row: EmojiPuzzleRow, random: () => number): Puzzle {
  const [category, emojis, answer] = row;
  const others = shuffleWith(
    EMOJI_PUZZLES.filter((r) => r[0] === category && r[2] !== answer).map((r) => r[2]),
    random,
  ).slice(0, CHOICES - 1);
  const choices = shuffleWith([answer, ...others], random);
  return { id: idOf(row), emojis, category, choices, correctIndex: choices.indexOf(answer) };
}

class EmojiDecode implements GameInstance {
  private puzzles: Puzzle[] = [];
  private index = -1;
  private phase: EmojiDecodePhase = 'question';
  private deadline: number | null = null;
  private askedAt = 0;
  private answers = new Map<string, { choice: number; at: number }>();
  private eligible = new Set<string>();
  private results: EmojiDecodeResult[] = [];
  private timer: number | null = null;
  private readonly questionMs: number;
  private streaks = new Map<string, number>();
  private bestStreak = new Map<string, number>();

  constructor(private readonly ctx: GameContext) {
    this.questionMs = Number(ctx.settings.questionTime) * 1000;
  }

  start(): void {
    const category = String(this.ctx.settings.category ?? 'all');
    const pool = category === 'all' ? EMOJI_PUZZLES : EMOJI_PUZZLES.filter((r) => r[0] === category);
    const rows = pickFresh(pool.length ? pool : EMOJI_PUZZLES, Number(this.ctx.settings.rounds), this.ctx.seen('emoji-decode'), idOf, this.ctx.random);
    this.puzzles = rows.map((r) => buildPuzzle(r, this.ctx.random));
    this.next();
  }

  private get current(): Puzzle {
    return this.puzzles[this.index];
  }

  private next(): void {
    this.index++;
    if (this.index >= this.puzzles.length) return this.finish();
    this.phase = 'question';
    this.answers.clear();
    this.results = [];
    this.eligible = new Set(this.ctx.connectedPlayers().map((p) => p.id));
    this.askedAt = this.ctx.now();
    this.deadline = this.askedAt + this.questionMs;
    this.ctx.clearTimer(this.timer);
    this.timer = this.ctx.setTimer(this.questionMs, () => this.close());
    this.ctx.sync();
  }

  handleInput(playerId: string, type: string, payload: unknown): void {
    if (type !== 'answer' || this.phase !== 'question') return;
    const p = (payload ?? {}) as { round?: unknown; choice?: unknown };
    if (p.round !== this.index + 1 || this.answers.has(playerId)) return;
    if (this.deadline === null || this.ctx.now() > this.deadline) return;
    if (!Number.isInteger(p.choice) || (p.choice as number) < 0 || (p.choice as number) >= this.current.choices.length) return;
    this.eligible.add(playerId);
    this.answers.set(playerId, { choice: p.choice as number, at: this.ctx.now() });
    this.ctx.sync();
    if (this.allIn()) this.close();
  }

  private allIn(): boolean {
    return this.answers.size > 0 && [...this.eligible].every((id) => !this.ctx.player(id)?.connected || this.answers.has(id));
  }

  private close(): void {
    if (this.phase !== 'question') return;
    this.ctx.clearTimer(this.timer);
    const q = this.current;
    this.results = [];
    for (const player of this.ctx.players()) {
      const a = this.answers.get(player.id);
      if (!a && !this.eligible.has(player.id)) continue;
      const correct = !!a && a.choice === q.correctIndex;
      const points = correct ? speedScore(this.questionMs - (a!.at - this.askedAt), this.questionMs) : 0;
      if (points) this.ctx.scores.award(player.id, points);
      const streak = correct ? (this.streaks.get(player.id) ?? 0) + 1 : 0;
      this.streaks.set(player.id, streak);
      this.bestStreak.set(player.id, Math.max(streak, this.bestStreak.get(player.id) ?? 0));
      this.results.push({ playerId: player.id, nickname: player.nickname, color: player.color, choice: a?.choice ?? null, correct, points });
    }
    this.results.sort((x, y) => y.points - x.points);
    this.phase = 'reveal';
    this.deadline = null;
    this.ctx.sync();
    this.timer = this.ctx.setTimer(REVEAL_MS, () => this.advance());
  }

  private advance(): void {
    this.ctx.scores.commitRound();
    this.next();
  }

  handleHostAction(type: string): void {
    if (type !== 'skip') return;
    if (this.phase === 'question') this.close();
    else {
      this.ctx.clearTimer(this.timer);
      this.advance();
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
    const highlights: string[] = [];
    const best = [...this.bestStreak.entries()].sort((a, b) => b[1] - a[1])[0];
    if (best && best[1] >= 3) highlights.push(`Longest streak: ${this.ctx.player(best[0])?.nickname ?? 'Someone'} (${best[1]} in a row)`);
    this.ctx.finish(highlights);
  }

  private publicPuzzle(): EmojiPuzzlePublic {
    const { id, emojis, category, choices } = this.current;
    return { id, emojis, category, choices };
  }

  hostView(): EmojiDecodeHostView {
    const distribution = this.current.choices.map(() => 0);
    for (const a of this.answers.values()) distribution[a.choice]++;
    return {
      game: 'emoji-decode',
      phase: this.phase,
      round: this.index + 1,
      totalRounds: this.puzzles.length,
      puzzle: this.publicPuzzle(),
      questionTime: this.questionMs / 1000,
      deadline: this.deadline,
      answeredIds: [...this.answers.keys()],
      eligibleCount: [...this.eligible].filter((id) => this.ctx.player(id)?.connected || this.answers.has(id)).length,
      reveal: this.phase === 'reveal' ? { correctIndex: this.current.correctIndex, distribution, results: this.results } : null,
      leaderboard: this.ctx.scores.leaderboard(),
      serverNow: this.ctx.now(),
    };
  }

  playerView(playerId: string): EmojiDecodePlayerView {
    const mine = this.results.find((r) => r.playerId === playerId);
    return {
      game: 'emoji-decode',
      phase: this.phase,
      round: this.index + 1,
      totalRounds: this.puzzles.length,
      puzzle: this.publicPuzzle(),
      deadline: this.deadline,
      myChoice: this.answers.get(playerId)?.choice ?? null,
      result: this.phase === 'reveal' ? { correct: mine?.correct ?? false, points: mine?.points ?? 0, correctIndex: this.current.correctIndex } : null,
      score: this.ctx.scores.get(playerId),
      rank: this.ctx.scores.rankOf(playerId),
      serverNow: this.ctx.now(),
    };
  }

  dispose(): void {
    this.ctx.clearTimer(this.timer);
  }
}

export const emojiDecode: GameModule = {
  meta: getGameMeta('emoji-decode')!,
  inputRateLimit: { perSecond: 3, burst: 6 },
  create: (ctx) => new EmojiDecode(ctx),
};
