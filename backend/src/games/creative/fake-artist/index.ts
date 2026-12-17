import {
  cleanText,
  FAKE_ARTIST_BRUSH,
  FAKE_GUESS_SECONDS,
  getGameMeta,
  PLAYER_COLORS,
  type DrawOp,
  type FakeArtistHostView,
  type FakeArtistPhase,
  type FakeArtistPlayerView,
  type FakeArtistReveal,
  type FakeArtistSeat,
} from '@dts/shared';
import type { GameContext, GameInstance, GameModule } from '../../../game-engine/types.js';
import { pickFresh, shuffleWith } from '../../../services/fresh.js';
import { DrawingBoard } from '../draw-and-guess/drawing.js';
import { compareGuess } from '../draw-and-guess/scoring.js';
import { FAKE_ARTIST_POOL, type FakeArtistWord } from './words.js';

export const REVEAL_MS = 10000;
export const FAKER_ESCAPE_POINTS = 1000;
export const FAKER_GUESS_POINTS = 700;
export const ARTIST_CATCH_POINTS = 400;
export const RIGHT_VOTE_POINTS = 200;
/** Short pause between lines so everyone sees whose turn is next. */
export const TURN_GAP_MS = 600;

class FakeArtist implements GameInstance {
  private words: FakeArtistWord[] = [];
  private round = 0;
  private phase: FakeArtistPhase = 'draw';
  private current!: FakeArtistWord;
  private seats: FakeArtistSeat[] = [];
  private fakerId = '';
  private fakerSeat: FakeArtistSeat | null = null;
  private turnIndex = 0;
  private lineStarted = false;
  /** Server-side id of the stroke being drawn this turn, and the client's id for it. */
  private strokeIds: { client: number; server: number } | null = null;
  private strokeSeq = 0;
  private readonly board = new DrawingBoard(PLAYER_COLORS);
  private drawingVersion = 0;
  private deadline: number | null = null;
  private votes = new Map<string, string>();
  private fakerGuess: string | null = null;
  private reveal: FakeArtistReveal | null = null;
  private timer: number | null = null;
  private readonly laps: number;
  private readonly turnMs: number;
  private readonly voteMs: number;
  private fakerCount = new Map<string, number>();
  private escapes = new Map<string, number>();

  constructor(private readonly ctx: GameContext) {
    this.laps = Number(ctx.settings.laps);
    this.turnMs = Number(ctx.settings.turnTime) * 1000;
    this.voteMs = Number(ctx.settings.voteTime) * 1000;
  }

  start(): void {
    this.words = pickFresh(FAKE_ARTIST_POOL, Number(this.ctx.settings.rounds), this.ctx.seen('fake-artist'), (w) => w.word, this.ctx.random);
    this.next();
  }

  private get totalTurns(): number {
    return this.seats.length * this.laps;
  }

  private get turnSeat(): FakeArtistSeat | null {
    return this.phase === 'draw' ? (this.seats[this.turnIndex % this.seats.length] ?? null) : null;
  }

  private next(): void {
    this.round++;
    if (this.round > this.words.length) return this.finish();
    const players = this.ctx.connectedPlayers();
    if (players.length < 2) return this.finish();
    this.current = this.words[this.round - 1];
    const least = Math.min(...players.map((p) => this.fakerCount.get(p.id) ?? 0));
    const candidates = players.filter((p) => (this.fakerCount.get(p.id) ?? 0) === least);
    this.fakerId = candidates[Math.floor(this.ctx.random() * candidates.length)].id;
    this.fakerCount.set(this.fakerId, least + 1);
    this.seats = shuffleWith(players.map((p) => ({ playerId: p.id, nickname: p.nickname, color: p.color })), this.ctx.random);
    // The faker never draws first: they get at least one line to copy from.
    if (this.seats[0].playerId === this.fakerId && this.seats.length > 1) this.seats.push(this.seats.shift()!);
    this.fakerSeat = this.seats.find((s) => s.playerId === this.fakerId)!;
    this.board.reset();
    this.drawingVersion++;
    this.votes.clear();
    this.fakerGuess = null;
    this.reveal = null;
    this.phase = 'draw';
    this.turnIndex = -1;
    this.ctx.emitHost('draw:full', this.fullDrawing());
    for (const p of this.ctx.connectedPlayers()) this.ctx.emitPlayer(p.id, 'draw:full', this.fullDrawing());
    this.nextTurn();
  }

  private nextTurn(): void {
    this.ctx.clearTimer(this.timer);
    this.lineStarted = false;
    this.strokeIds = null;
    // Skip seats whose player is gone or offline.
    do this.turnIndex++;
    while (this.turnIndex < this.totalTurns && !this.ctx.player(this.seats[this.turnIndex % this.seats.length].playerId)?.connected);
    if (this.turnIndex >= this.totalTurns) return this.startVote();
    this.deadline = this.ctx.now() + this.turnMs;
    this.timer = this.ctx.setTimer(this.turnMs, () => this.nextTurn());
    this.ctx.sync();
  }

  private endTurn(): void {
    this.ctx.clearTimer(this.timer);
    this.deadline = null;
    this.ctx.sync();
    this.timer = this.ctx.setTimer(TURN_GAP_MS, () => this.nextTurn());
  }

  handleInput(playerId: string, type: string, payload: unknown): void {
    const p = (payload ?? {}) as { round?: unknown; ops?: unknown; text?: unknown; playerId?: unknown };
    if (type === 'resync') {
      this.ctx.emitPlayer(playerId, 'draw:full', this.fullDrawing());
      return;
    }
    if (type === 'draw' || type === 'end') return this.handleDraw(playerId, type, p.ops);
    if (p.round !== this.round) return;
    if (type === 'vote' && this.phase === 'vote') {
      if (!this.isSeat(playerId) || this.votes.has(playerId)) return;
      if (typeof p.playerId !== 'string' || p.playerId === playerId || !this.isSeat(p.playerId)) return;
      this.votes.set(playerId, p.playerId);
      this.ctx.sync();
      if (this.allVoted()) this.closeVote();
    } else if (type === 'guess' && this.phase === 'guess' && playerId === this.fakerId && this.fakerGuess === null) {
      const text = cleanText(p.text, 40);
      if (!text) return;
      this.fakerGuess = text;
      this.finishRound(true, compareGuess(text, this.current.word) === 'correct', false);
    }
  }

  private handleDraw(playerId: string, type: string, rawOps: unknown): void {
    const seat = this.turnSeat;
    if (!seat || seat.playerId !== playerId || this.deadline === null) return;
    if (type === 'end') {
      if (this.lineStarted) this.endTurn();
      return;
    }
    if (!Array.isArray(rawOps) || rawOps.length === 0 || rawOps.length > 20) return;
    const applied: DrawOp[] = [];
    for (const raw of rawOps) {
      if (!raw || typeof raw !== 'object') continue;
      const op = raw as Record<string, unknown>;
      let out: DrawOp | null = null;
      if (op.op === 'begin' && !this.lineStarted && Number.isInteger(op.id)) {
        const server = ++this.strokeSeq;
        out = this.board.apply({ ...op, id: server, color: seat.color, size: FAKE_ARTIST_BRUSH, erase: false });
        if (out) {
          this.lineStarted = true;
          this.strokeIds = { client: op.id as number, server };
        }
      } else if (op.op === 'points' && this.strokeIds && op.id === this.strokeIds.client) {
        out = this.board.apply({ ...op, id: this.strokeIds.server });
      }
      // Undo and clear are not allowed: every line stays.
      if (out) applied.push(out);
    }
    if (!applied.length) return;
    this.drawingVersion++;
    const msg = { ops: applied, version: this.drawingVersion };
    this.ctx.emitHost('draw:ops', msg);
    for (const pl of this.ctx.players()) if (pl.id !== playerId && pl.connected) this.ctx.emitPlayer(pl.id, 'draw:ops', msg);
    if (applied.some((o) => o.op === 'begin')) this.ctx.sync();
  }

  private isSeat(id: string): boolean {
    return this.seats.some((s) => s.playerId === id);
  }

  private allVoted(): boolean {
    return this.seats.every((s) => !this.ctx.player(s.playerId)?.connected || this.votes.has(s.playerId));
  }

  private startVote(): void {
    this.ctx.clearTimer(this.timer);
    this.phase = 'vote';
    this.deadline = this.ctx.now() + this.voteMs;
    this.timer = this.ctx.setTimer(this.voteMs, () => this.closeVote());
    this.ctx.sync();
  }

  private voteCounts(): Map<string, number> {
    const counts = new Map<string, number>();
    for (const target of this.votes.values()) counts.set(target, (counts.get(target) ?? 0) + 1);
    return counts;
  }

  private closeVote(): void {
    if (this.phase !== 'vote') return;
    this.ctx.clearTimer(this.timer);
    const counts = this.voteCounts();
    const fakerVotes = counts.get(this.fakerId) ?? 0;
    const caught = fakerVotes > 0 && [...counts.entries()].every(([id, n]) => id === this.fakerId || n < fakerVotes);
    if (!caught) return this.finishRound(false, false, false);
    if (!this.ctx.player(this.fakerId)?.connected) return this.finishRound(true, false, false);
    this.phase = 'guess';
    this.deadline = this.ctx.now() + FAKE_GUESS_SECONDS * 1000;
    this.timer = this.ctx.setTimer(FAKE_GUESS_SECONDS * 1000, () => this.finishRound(true, false, false));
    this.ctx.sync();
  }

  private finishRound(caught: boolean, guessedWord: boolean, fakerLeft: boolean): void {
    if (this.phase === 'reveal') return;
    this.ctx.clearTimer(this.timer);
    const points = new Map<string, number>();
    const add = (id: string, n: number) => points.set(id, (points.get(id) ?? 0) + n);
    if (!fakerLeft) {
      if (!caught) add(this.fakerId, FAKER_ESCAPE_POINTS);
      else if (guessedWord) add(this.fakerId, FAKER_GUESS_POINTS);
      else for (const s of this.seats) if (s.playerId !== this.fakerId) add(s.playerId, ARTIST_CATCH_POINTS);
      for (const [voter, target] of this.votes) if (target === this.fakerId && voter !== this.fakerId) add(voter, RIGHT_VOTE_POINTS);
      if (!caught || guessedWord) this.escapes.set(this.fakerId, (this.escapes.get(this.fakerId) ?? 0) + 1);
    }
    for (const [id, n] of points) if (this.ctx.player(id)) this.ctx.scores.award(id, n);
    const faker = this.fakerSeat!;
    this.reveal = {
      word: this.current.word,
      fakerId: this.fakerId,
      fakerName: faker.nickname,
      fakerColor: faker.color,
      caught,
      fakerGuess: this.fakerGuess,
      guessedWord,
      fakerLeft,
      votes: [...this.voteCounts().entries()].map(([playerId, votes]) => ({ playerId, votes })),
      points: [...points.entries()].map(([playerId, n]) => ({ playerId, points: n })),
    };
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
    if (type === 'resync') {
      this.ctx.emitHost('draw:full', this.fullDrawing());
      return;
    }
    if (type !== 'skip') return;
    if (this.phase === 'draw') this.nextTurn();
    else if (this.phase === 'vote') this.closeVote();
    else if (this.phase === 'guess') this.finishRound(true, false, false);
    else {
      this.ctx.clearTimer(this.timer);
      this.advance();
    }
  }

  onPlayerConnectionChanged(playerId: string, connected: boolean): void {
    if (connected) return;
    if (this.phase === 'draw' && this.turnSeat?.playerId === playerId && this.deadline !== null) this.nextTurn();
    else if (this.phase === 'vote' && this.allVoted()) this.closeVote();
  }

  onPlayerRemoved(playerId: string): void {
    if (!this.isSeat(playerId) || this.phase === 'reveal') return;
    if (playerId === this.fakerId) return this.finishRound(false, false, true);
    this.votes.delete(playerId);
    for (const [voter, target] of this.votes) if (target === playerId) this.votes.delete(voter);
    this.onPlayerConnectionChanged(playerId, false);
  }

  private fullDrawing() {
    return { strokes: this.board.strokes, version: this.drawingVersion };
  }

  private finish(): void {
    const highlights: string[] = [];
    const best = [...this.escapes.entries()].sort((a, b) => b[1] - a[1])[0];
    if (best) highlights.push(`Best bluffer: ${this.ctx.player(best[0])?.nickname ?? 'Someone'} (got away ${best[1]} time${best[1] === 1 ? '' : 's'})`);
    this.ctx.finish(highlights);
  }

  hostView(): FakeArtistHostView {
    return {
      game: 'fake-artist',
      phase: this.phase,
      round: this.round,
      totalRounds: this.words.length,
      category: this.current.category,
      seats: this.seats,
      turn: this.turnSeat,
      turnNumber: Math.min(this.turnIndex + 1, this.totalTurns),
      totalTurns: this.totalTurns,
      turnTime: this.turnMs / 1000,
      voteTime: this.voteMs / 1000,
      deadline: this.deadline,
      drawingVersion: this.drawingVersion,
      votedIds: [...this.votes.keys()],
      reveal: this.reveal,
      leaderboard: this.ctx.scores.leaderboard(),
      serverNow: this.ctx.now(),
    };
  }

  playerView(playerId: string): FakeArtistPlayerView {
    const seated = this.isSeat(playerId);
    const role = !seated ? 'spectator' : playerId === this.fakerId ? 'faker' : 'artist';
    const turn = this.turnSeat;
    return {
      game: 'fake-artist',
      phase: this.phase,
      round: this.round,
      totalRounds: this.words.length,
      role,
      category: this.current.category,
      word: role === 'artist' || this.phase === 'reveal' ? this.current.word : null,
      seats: this.seats,
      turn,
      myTurn: turn?.playerId === playerId && this.deadline !== null,
      lineStarted: this.lineStarted,
      myColor: this.ctx.player(playerId)?.color ?? PLAYER_COLORS[0],
      turnNumber: Math.min(this.turnIndex + 1, this.totalTurns),
      totalTurns: this.totalTurns,
      deadline: this.deadline,
      drawingVersion: this.drawingVersion,
      myVote: this.votes.get(playerId) ?? null,
      myGuess: playerId === this.fakerId ? this.fakerGuess : null,
      reveal: this.reveal,
      myPoints: this.reveal?.points.find((p) => p.playerId === playerId)?.points ?? 0,
      score: this.ctx.scores.get(playerId),
      rank: this.ctx.scores.rankOf(playerId),
      serverNow: this.ctx.now(),
    };
  }

  dispose(): void {
    this.ctx.clearTimer(this.timer);
  }
}

export const fakeArtist: GameModule = {
  meta: getGameMeta('fake-artist')!,
  inputRateLimit: { perSecond: 40, burst: 80 },
  create: (ctx) => new FakeArtist(ctx),
};
