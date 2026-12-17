import {
  cleanText,
  getGameMeta,
  INK_LIMIT_STROKES,
  INK_TURN_CHANCE,
  type DrawGuessCorrect,
  type DrawGuessHostView,
  type DrawGuessPhase,
  type DrawGuessPlayerView,
  type DrawFullEvent,
  type DrawOp,
  type DrawOpsEvent,
} from '@dts/shared';
import type { GameContext, GameInstance, GameModule } from '../../../game-engine/types.js';
import type { DrawingWordRecord } from '../../../services/content.js';
import { DrawingBoard } from './drawing.js';
import { compareGuess, drawerScore, guesserScore, maskWord } from './scoring.js';

export const CHOOSE_MS = 12000;
/** The reveal also shows the scoreboard, so it stays up a little longer. */
export const REVEAL_MS = 8000;
export const DRAWER_GRACE_MS = 8000;
const MAX_GUESSES_PER_TURN = 40;
const FALLBACK_WORDS: DrawingWordRecord[] = [
  { word: 'cat', hint: 'Purrs, naps and ignores you' },
  { word: 'house', hint: 'Where the heart is' },
  { word: 'sun', hint: 'Rises every morning' },
  { word: 'tree', hint: 'Home for nests and swings' },
  { word: 'car', hint: 'Four wheels and a steering wheel' },
  { word: 'pizza', hint: 'Round, cheesy and sliced' },
  { word: 'rocket', hint: 'Blasts off into space' },
  { word: 'guitar', hint: 'Six strings to strum' },
  { word: 'banana', hint: 'Comes in its own yellow wrapper' },
  { word: 'robot', hint: 'Metal helper that beeps' },
  { word: 'rainbow', hint: 'Seven colours after a storm' },
  { word: 'umbrella', hint: 'Opens up when it pours' },
];

class DrawAndGuess implements GameInstance {
  private words: DrawingWordRecord[] = [];
  private wordCursor = 0;
  private rotation: string[] = [];
  private rotationCursor = 0;
  private turn = 0;
  private totalTurns: number;
  private readonly drawMs: number;
  private phase: DrawGuessPhase = 'choosing';
  private drawerId = '';
  private choices: DrawingWordRecord[] = [];
  private word = '';
  private clue: string | null = null;
  private revealed = new Set<number>();
  private board = new DrawingBoard();
  private drawingVersion = 0;
  private correct: DrawGuessCorrect[] = [];
  private guesses = new Map<string, { text: string; close: boolean }[]>();
  private guessCount = 0;
  private drawStartedAt = 0;
  private deadline: number | null = null;
  private drawerPoints = 0;
  private timer: number | null = null;
  private hintTimers: number[] = [];
  private drawerGraceTimer: number | null = null;

  constructor(private readonly ctx: GameContext) {
    this.totalTurns = Number(ctx.settings.turns);
    this.drawMs = Number(ctx.settings.drawTime) * 1000;
  }

  async start(): Promise<void> {
    const loaded = await this.ctx.content.getDrawingWords({
      language: 'en',
      difficulty: String(this.ctx.settings.difficulty ?? 'mixed'),
      count: Math.max(30, this.totalTurns * 3 + 6),
    });
    this.words = loaded.length >= 3 ? loaded : FALLBACK_WORDS;
    this.rotation = this.shuffle(this.ctx.connectedPlayers().map((p) => p.id));
    this.nextTurn();
  }

  private shuffle<T>(arr: T[]): T[] {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(this.ctx.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  /** Decide whether this turn is a limited-ink turn. */
  private rollInk(): number | null {
    const mode = String(this.ctx.settings.limitedInk ?? 'off');
    if (mode === 'always') return INK_LIMIT_STROKES;
    if (mode === 'sometimes' && this.ctx.random() < INK_TURN_CHANCE) return INK_LIMIT_STROKES;
    return null;
  }

  private takeWord(): DrawingWordRecord {
    const w = this.words[this.wordCursor % this.words.length];
    this.wordCursor++;
    return w;
  }

  /** Fair rotation: walk the shuffled order, skipping anyone disconnected or removed. New joiners are appended. */
  private pickDrawer(): string | null {
    for (let i = 0; i < this.rotation.length; i++) {
      const id = this.rotation[this.rotationCursor % this.rotation.length];
      this.rotationCursor++;
      if (this.ctx.player(id)?.connected) return id;
    }
    return null;
  }

  private clearTurnTimers(): void {
    this.ctx.clearTimer(this.timer);
    this.ctx.clearTimer(this.drawerGraceTimer);
    this.drawerGraceTimer = null;
    for (const t of this.hintTimers) this.ctx.clearTimer(t);
    this.hintTimers = [];
  }

  private nextTurn(): void {
    this.clearTurnTimers();
    if (this.turn >= this.totalTurns || this.ctx.connectedPlayers().length < 2) return this.finish();
    const drawer = this.pickDrawer();
    if (!drawer) return this.finish();
    this.turn++;
    this.drawerId = drawer;
    this.phase = 'choosing';
    this.choices = [this.takeWord(), this.takeWord(), this.takeWord()];
    this.word = '';
    this.clue = null;
    this.revealed.clear();
    this.board.reset(this.rollInk());
    this.drawingVersion = 0;
    this.correct = [];
    this.guesses.clear();
    this.guessCount = 0;
    this.drawerPoints = 0;
    this.deadline = this.ctx.now() + CHOOSE_MS;
    this.timer = this.ctx.setTimer(CHOOSE_MS, () => this.chooseWord(Math.floor(this.ctx.random() * this.choices.length)));
    this.ctx.sync();
  }

  private chooseWord(index: number): void {
    if (this.phase !== 'choosing') return;
    this.ctx.clearTimer(this.timer);
    const picked = this.choices[index] ?? this.choices[0];
    this.word = picked.word;
    this.clue = this.ctx.settings.clue === false ? null : picked.hint;
    this.phase = 'drawing';
    this.drawStartedAt = this.ctx.now();
    this.deadline = this.drawStartedAt + this.drawMs;
    this.timer = this.ctx.setTimer(this.drawMs, () => this.endTurn());
    if (this.ctx.settings.hints !== false) this.scheduleHints();
    this.ctx.sync();
  }

  private scheduleHints(): void {
    const letters = [...this.word].map((c, i) => (/[\p{L}\p{N}]/u.test(c) ? i : -1)).filter((i) => i >= 0);
    if (letters.length < 4) return;
    const maxReveal = Math.min(2, Math.floor(letters.length / 3));
    const order = this.shuffle(letters);
    for (let k = 0; k < maxReveal; k++) {
      const at = this.drawMs * (k === 0 ? 0.5 : 0.75);
      this.hintTimers.push(
        this.ctx.setTimer(at, () => {
          if (this.phase !== 'drawing') return;
          this.revealed.add(order[k]);
          this.ctx.sync();
        }),
      );
    }
  }

  handleInput(playerId: string, type: string, payload: unknown): void {
    const p = (payload ?? {}) as Record<string, unknown>;
    if (type === 'choose') {
      if (playerId !== this.drawerId || this.phase !== 'choosing') return;
      const idx = Number(p.index);
      if (!Number.isInteger(idx) || idx < 0 || idx >= this.choices.length) return;
      this.chooseWord(idx);
    } else if (type === 'draw') {
      if (playerId !== this.drawerId || this.phase !== 'drawing') return;
      if (!Array.isArray(p.ops) || p.ops.length === 0 || p.ops.length > 24) return;
      const applied: DrawOp[] = [];
      for (const raw of p.ops) {
        const op = this.board.apply(raw);
        if (op) applied.push(op);
      }
      if (applied.length === 0) return;
      this.drawingVersion++;
      // Stream operations (not images) to the shared screen and to guessers' phones.
      const msg: DrawOpsEvent = { ops: applied, version: this.drawingVersion };
      this.ctx.emitHost('draw:ops', msg);
      for (const pl of this.ctx.players()) if (pl.id !== this.drawerId && pl.connected) this.ctx.emitPlayer(pl.id, 'draw:ops', msg);
      // On limited-ink turns every new line changes the ink meter on all screens.
      if (this.board.strokeLimit !== null && applied.some((o) => o.op === 'begin')) this.ctx.sync();
    } else if (type === 'resync') {
      if (playerId === this.drawerId) return;
      this.ctx.emitPlayer(playerId, 'draw:full', this.fullDrawing());
    } else if (type === 'guess') {
      this.handleGuess(playerId, cleanText(p.text, 40));
    }
  }

  private handleGuess(playerId: string, text: string): void {
    if (this.phase !== 'drawing' || playerId === this.drawerId || !text) return;
    if (this.correct.some((c) => c.playerId === playerId)) return;
    const mine = this.guesses.get(playerId) ?? [];
    if (mine.length >= MAX_GUESSES_PER_TURN) return;
    const verdict = compareGuess(text, this.word);
    this.guessCount++;
    if (verdict === 'correct') {
      const player = this.ctx.player(playerId)!;
      const points = guesserScore(this.deadline! - this.ctx.now(), this.drawMs, this.correct.length === 0);
      this.ctx.scores.award(playerId, points);
      this.correct.push({ playerId, nickname: player.nickname, color: player.color, points });
      this.ctx.emitHost('draw:correct', { nickname: player.nickname });
      this.ctx.sync();
      if (this.everyoneGuessed()) this.endTurn();
      return;
    }
    mine.push({ text, close: verdict === 'close' });
    this.guesses.set(playerId, mine);
    // The host only learns that a guess happened, never its text: guesses stay hidden from the artist.
    this.ctx.emitHost('draw:guess', { count: this.guessCount });
    this.ctx.sync();
  }

  private guessers(): string[] {
    return this.ctx.connectedPlayers().map((p) => p.id).filter((id) => id !== this.drawerId);
  }

  private everyoneGuessed(): boolean {
    const g = this.guessers();
    return g.length > 0 && g.every((id) => this.correct.some((c) => c.playerId === id));
  }

  private endTurn(): void {
    if (this.phase !== 'drawing' && this.phase !== 'choosing') return;
    this.clearTurnTimers();
    if (!this.word) this.word = this.choices[0].word;
    const guesserCount = Math.max(this.guessers().length, this.correct.length);
    this.drawerPoints = this.ctx.player(this.drawerId) ? drawerScore(this.correct.length, guesserCount) : 0;
    if (this.drawerPoints) this.ctx.scores.award(this.drawerId, this.drawerPoints);
    this.phase = 'reveal';
    this.deadline = null;
    this.ctx.sync();
    // The reveal screen shows the word and the scoreboard together, then straight on to the next turn.
    this.timer = this.ctx.setTimer(REVEAL_MS, () => {
      this.ctx.scores.commitRound();
      this.nextTurn();
    });
  }

  private fullDrawing(): DrawFullEvent {
    return { strokes: this.board.strokes, version: this.drawingVersion };
  }

  handleHostAction(type: string): void {
    if (type === 'resync') {
      this.ctx.emitHost('draw:full', this.fullDrawing());
      return;
    }
    if (type !== 'skip') return;
    if (this.phase === 'choosing' || this.phase === 'drawing') this.endTurn();
  }

  onPlayerJoined(playerId: string): void {
    this.rotation.push(playerId);
  }

  onPlayerConnectionChanged(playerId: string, connected: boolean): void {
    if (playerId === this.drawerId && (this.phase === 'choosing' || this.phase === 'drawing')) {
      this.ctx.clearTimer(this.drawerGraceTimer);
      this.drawerGraceTimer = connected ? null : this.ctx.setTimer(DRAWER_GRACE_MS, () => this.endTurn());
      return;
    }
    if (this.phase === 'drawing' && this.everyoneGuessed()) this.endTurn();
  }

  onPlayerRemoved(playerId: string): void {
    this.rotation = this.rotation.filter((id) => id !== playerId);
    if (playerId === this.drawerId && (this.phase === 'choosing' || this.phase === 'drawing')) this.endTurn();
    else if (this.phase === 'drawing' && this.everyoneGuessed()) this.endTurn();
  }

  private finish(): void {
    this.clearTurnTimers();
    this.ctx.finish([`${this.turn} drawing${this.turn === 1 ? '' : 's'} completed`]);
  }

  hostView(): DrawGuessHostView {
    const drawer = this.ctx.player(this.drawerId);
    return {
      game: 'draw-and-guess',
      phase: this.phase,
      turn: this.turn,
      totalTurns: this.totalTurns,
      drawerId: this.drawerId,
      drawerName: drawer?.nickname ?? 'Artist',
      drawerColor: drawer?.color ?? '#F472B6',
      hint: this.word ? maskWord(this.word, this.revealed) : [],
      clue: this.clue,
      inkLimit: this.board.strokeLimit,
      inkUsed: this.board.strokesStarted,
      deadline: this.deadline,
      drawTime: this.drawMs / 1000,
      drawingVersion: this.drawingVersion,
      correct: this.correct,
      guessCount: this.guessCount,
      guesserCount: this.guessers().length,
      word: this.phase === 'reveal' || this.phase === 'leaderboard' ? this.word : null,
      drawerPoints: this.drawerPoints,
      leaderboard: this.ctx.scores.leaderboard(),
      serverNow: this.ctx.now(),
    };
  }

  playerView(playerId: string): DrawGuessPlayerView {
    const isDrawer = playerId === this.drawerId;
    const revealed = this.phase === 'reveal' || this.phase === 'leaderboard';
    const mineCorrect = this.correct.find((c) => c.playerId === playerId);
    return {
      game: 'draw-and-guess',
      phase: this.phase,
      turn: this.turn,
      totalTurns: this.totalTurns,
      role: isDrawer ? 'drawer' : 'guesser',
      drawerName: this.ctx.player(this.drawerId)?.nickname ?? 'Artist',
      choices: isDrawer && this.phase === 'choosing' ? this.choices.map((c) => c.word) : null,
      word: (isDrawer && this.phase === 'drawing') || revealed ? this.word : null,
      hint: this.word ? maskWord(this.word, this.revealed) : [],
      clue: this.clue,
      inkLimit: this.board.strokeLimit,
      inkUsed: this.board.strokesStarted,
      deadline: this.deadline,
      drawingVersion: this.drawingVersion,
      guessed: !!mineCorrect,
      myGuesses: this.guesses.get(playerId) ?? [],
      myPoints: isDrawer ? this.drawerPoints : mineCorrect?.points ?? 0,
      score: this.ctx.scores.get(playerId),
      rank: this.ctx.scores.rankOf(playerId),
      serverNow: this.ctx.now(),
    };
  }

  dispose(): void {
    this.clearTurnTimers();
  }
}

export const drawAndGuess: GameModule = {
  meta: getGameMeta('draw-and-guess')!,
  inputRateLimit: { perSecond: 40, burst: 80 },
  create: (ctx) => new DrawAndGuess(ctx),
};
