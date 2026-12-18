import {
  getGameMeta,
  levenshtein,
  normalizeAnswer,
  type EmojiDecodeGuess,
  type EmojiDecodeHostView,
  type EmojiDecodePhase,
  type EmojiDecodePlayerView,
  type EmojiDecodeResult,
  type EmojiPuzzlePublic,
} from '@dts/shared';
import type { GameContext, GameInstance, GameModule } from '../../../game-engine/types.js';
import { pickFresh, shuffleWith } from '../../../services/fresh.js';
import { speedScore } from '../brain-battle/scoring.js';
import { EMOJI_PUZZLES, type EmojiPuzzleRow } from './puzzles.js';

export const REVEAL_MS = 7000;
/** Letters start appearing once this share of the time has gone... */
export const HINT_START = 0.5;
/** ...and the last one lands by this share, leaving a few seconds to type. */
export const HINT_END = 0.9;
/** The hint never shows more than this share of the letters. */
export const HINT_MAX_SHARE = 0.5;
const MAX_GUESS_LENGTH = 80;
const KEEP_GUESSES = 8;

const PROMPTS: Record<string, string> = {
  Movies: 'Name the movie',
  Songs: 'Name the song',
  Peribahasa: 'Name the peribahasa',
  Phrases: 'Name the phrase or idiom',
  Food: 'Name the food or drink',
  Places: 'Name the place',
};

interface Puzzle {
  id: string;
  emojis: string;
  category: string;
  answer: string;
  /** Indexes of letters and digits in the answer, in the order the hint reveals them. */
  revealOrder: number[];
  maxReveal: number;
}

const idOf = (r: EmojiPuzzleRow) => `${r[0]}:${r[2]}`;
const isLetter = (ch: string) => /[\p{L}\p{N}]/u.test(ch);

export function buildPuzzle(row: EmojiPuzzleRow, random: () => number): Puzzle {
  const [category, emojis, answer] = row;
  const chars = [...answer];
  const letters = chars.map((c, i) => (isLetter(c) ? i : -1)).filter((i) => i >= 0);
  return { id: idOf(row), emojis, category, answer, revealOrder: shuffleWith(letters, random), maxReveal: Math.floor(letters.length * HINT_MAX_SHARE) };
}

/** Letters and digits only, lower case, accents dropped; "the", "a" and "an" are optional. */
const squash = (s: string) => normalizeAnswer(s).replace(/ /g, '');

/**
 * Typed answers are matched loosely: case, spacing, punctuation and a leading "the" don't matter,
 * and long answers forgive a typo per ten letters. Near misses are flagged so the player knows to keep going.
 */
export function checkGuess(guess: string, answer: string): 'correct' | 'close' | 'wrong' {
  const g = squash(guess);
  const w = squash(answer);
  if (!g) return 'wrong';
  if (g === w) return 'correct';
  const dist = levenshtein(g, w);
  if (dist <= Math.floor(w.length / 10)) return 'correct';
  if (w.length >= 4 && dist <= Math.max(1, Math.floor(w.length / 5))) return 'close';
  return 'wrong';
}

interface PlayerRound {
  guesses: EmojiDecodeGuess[];
  count: number;
  solvedAt: number | null;
  points: number;
}

class EmojiDecode implements GameInstance {
  private puzzles: Puzzle[] = [];
  private index = -1;
  private phase: EmojiDecodePhase = 'question';
  private deadline: number | null = null;
  private askedAt = 0;
  private revealed = 0;
  private rounds = new Map<string, PlayerRound>();
  private eligible = new Set<string>();
  private results: EmojiDecodeResult[] = [];
  private timer: number | null = null;
  private hintTimer: number | null = null;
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
    this.rounds.clear();
    this.results = [];
    this.revealed = 0;
    this.eligible = new Set(this.ctx.connectedPlayers().map((p) => p.id));
    this.askedAt = this.ctx.now();
    this.deadline = this.askedAt + this.questionMs;
    this.ctx.clearTimer(this.timer);
    this.timer = this.ctx.setTimer(this.questionMs, () => this.close());
    this.scheduleHint();
    this.ctx.sync();
  }

  /** Letters drop in one at a time across the last part of the clock, up to half the answer. */
  private scheduleHint(): void {
    this.ctx.clearTimer(this.hintTimer);
    this.hintTimer = null;
    const max = this.current.maxReveal;
    if (this.revealed >= max) return;
    const at = this.questionMs * (HINT_START + ((HINT_END - HINT_START) * this.revealed) / max);
    const wait = Math.max(0, this.askedAt + at - this.ctx.now());
    this.hintTimer = this.ctx.setTimer(wait, () => {
      if (this.phase !== 'question') return;
      this.revealed++;
      this.ctx.sync();
      this.scheduleHint();
    });
  }

  handleInput(playerId: string, type: string, payload: unknown): void {
    if (type !== 'guess' || this.phase !== 'question') return;
    const p = (payload ?? {}) as { round?: unknown; text?: unknown };
    if (p.round !== this.index + 1 || typeof p.text !== 'string') return;
    if (this.deadline === null || this.ctx.now() > this.deadline) return;
    const text = p.text.trim().slice(0, MAX_GUESS_LENGTH);
    if (!text) return;
    const mine = this.rounds.get(playerId) ?? { guesses: [], count: 0, solvedAt: null, points: 0 };
    if (mine.solvedAt !== null) return;
    this.eligible.add(playerId);
    mine.count++;
    const verdict = checkGuess(text, this.current.answer);
    if (verdict === 'correct') {
      mine.solvedAt = this.ctx.now();
      mine.points = speedScore(this.questionMs - (mine.solvedAt - this.askedAt), this.questionMs);
    } else {
      mine.guesses = [...mine.guesses, { text, close: verdict === 'close' }].slice(-KEEP_GUESSES);
    }
    this.rounds.set(playerId, mine);
    this.ctx.sync();
    if (this.allIn()) this.close();
  }

  private solved(id: string): boolean {
    return (this.rounds.get(id)?.solvedAt ?? null) !== null;
  }

  private allIn(): boolean {
    const live = [...this.eligible].filter((id) => this.ctx.player(id)?.connected);
    return live.length > 0 && live.every((id) => this.solved(id));
  }

  private close(): void {
    if (this.phase !== 'question') return;
    this.ctx.clearTimer(this.timer);
    this.ctx.clearTimer(this.hintTimer);
    this.hintTimer = null;
    this.results = [];
    for (const player of this.ctx.players()) {
      const r = this.rounds.get(player.id);
      if (!r && !this.eligible.has(player.id)) continue;
      const correct = !!r && r.solvedAt !== null;
      const points = correct ? r!.points : 0;
      if (points) this.ctx.scores.award(player.id, points);
      const streak = correct ? (this.streaks.get(player.id) ?? 0) + 1 : 0;
      this.streaks.set(player.id, streak);
      this.bestStreak.set(player.id, Math.max(streak, this.bestStreak.get(player.id) ?? 0));
      this.results.push({ playerId: player.id, nickname: player.nickname, color: player.color, correct, points, guesses: r?.count ?? 0 });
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
    this.rounds.delete(playerId);
    if (this.phase === 'question' && this.allIn()) this.close();
  }

  private finish(): void {
    const highlights: string[] = [];
    const best = [...this.bestStreak.entries()].sort((a, b) => b[1] - a[1])[0];
    if (best && best[1] >= 3) highlights.push(`Longest streak: ${this.ctx.player(best[0])?.nickname ?? 'Someone'} (${best[1]} in a row)`);
    this.ctx.finish(highlights);
  }

  private publicPuzzle(): EmojiPuzzlePublic {
    const { id, emojis, category, answer, revealOrder } = this.current;
    const shown = new Set(revealOrder.slice(0, this.revealed));
    return {
      id,
      emojis,
      category,
      prompt: PROMPTS[category] ?? 'Name it',
      hint: [...answer].map((ch, i) => (isLetter(ch) && !shown.has(i) ? '_' : ch)),
      letters: revealOrder.length,
      revealedLetters: this.revealed,
    };
  }

  hostView(): EmojiDecodeHostView {
    return {
      game: 'emoji-decode',
      phase: this.phase,
      round: this.index + 1,
      totalRounds: this.puzzles.length,
      puzzle: this.publicPuzzle(),
      questionTime: this.questionMs / 1000,
      deadline: this.deadline,
      solvedIds: [...this.rounds.entries()].filter(([, r]) => r.solvedAt !== null).map(([id]) => id),
      eligibleCount: [...this.eligible].filter((id) => this.ctx.player(id)?.connected || this.solved(id)).length,
      reveal: this.phase === 'reveal' ? { answer: this.current.answer, results: this.results } : null,
      leaderboard: this.ctx.scores.leaderboard(),
      serverNow: this.ctx.now(),
    };
  }

  playerView(playerId: string): EmojiDecodePlayerView {
    const r = this.rounds.get(playerId);
    const solved = r?.solvedAt != null;
    const mine = this.results.find((x) => x.playerId === playerId);
    return {
      game: 'emoji-decode',
      phase: this.phase,
      round: this.index + 1,
      totalRounds: this.puzzles.length,
      puzzle: this.publicPuzzle(),
      deadline: this.deadline,
      solved,
      myPoints: r?.points ?? 0,
      myGuesses: r?.guesses ?? [],
      answer: solved || this.phase === 'reveal' ? this.current.answer : null,
      result: this.phase === 'reveal' ? { correct: mine?.correct ?? false, points: mine?.points ?? 0 } : null,
      score: this.ctx.scores.get(playerId),
      rank: this.ctx.scores.rankOf(playerId),
      serverNow: this.ctx.now(),
    };
  }

  dispose(): void {
    this.ctx.clearTimer(this.timer);
    this.ctx.clearTimer(this.hintTimer);
  }
}

export const emojiDecode: GameModule = {
  meta: getGameMeta('emoji-decode')!,
  inputRateLimit: { perSecond: 4, burst: 8 },
  create: (ctx) => new EmojiDecode(ctx),
};
