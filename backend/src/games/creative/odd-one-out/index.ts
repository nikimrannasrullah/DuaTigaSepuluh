import {
  cleanText,
  getGameMeta,
  normalizeAnswer,
  ODD_CLUE_MAX,
  type OddClue,
  type OddOneOutHostView,
  type OddOneOutPhase,
  type OddOneOutPlayerView,
  type OddOneOutReveal,
} from '@dts/shared';
import type { GameContext, GameInstance, GameModule } from '../../../game-engine/types.js';
import { pickFresh } from '../../../services/fresh.js';
import { ODD_ONE_OUT_PAIRS } from './pairs.js';

export const REVEAL_MS = 10000;
/** Odd one out survives the vote. */
export const ODD_ESCAPE_POINTS = 800;
/** Everyone with the majority word, when the odd one is caught. */
export const TEAM_CATCH_POINTS = 300;
/** Extra for each player who voted for the odd one. */
export const RIGHT_VOTE_POINTS = 200;

/** A clue is one word and must not give the word away. */
export function validClue(clue: string, word: string): boolean {
  const c = normalizeAnswer(clue).replace(/ /g, '');
  if (c.length < 2 || /\s/.test(clue.trim())) return false;
  const w = normalizeAnswer(word).replace(/ /g, '');
  return !c.includes(w) && !w.includes(c);
}

class OddOneOut implements GameInstance {
  private pairs: [string, string][] = [];
  private round = 0;
  private phase: OddOneOutPhase = 'clue';
  private deadline: number | null = null;
  private majority = '';
  private odd = '';
  private oddId = '';
  private oddSeat = { nickname: 'Someone', color: '#94A3B8' };
  private words = new Map<string, string>();
  private clues = new Map<string, string>();
  private votes = new Map<string, string>();
  private reveal: OddOneOutReveal | null = null;
  private timer: number | null = null;
  private readonly clueMs: number;
  private readonly voteMs: number;
  private escapes = new Map<string, number>();
  private oddCount = new Map<string, number>();

  constructor(private readonly ctx: GameContext) {
    this.clueMs = Number(ctx.settings.clueTime) * 1000;
    this.voteMs = Number(ctx.settings.voteTime) * 1000;
  }

  start(): void {
    this.pairs = pickFresh(ODD_ONE_OUT_PAIRS, Number(this.ctx.settings.rounds), this.ctx.seen('odd-one-out'), (p) => p.join('|'), this.ctx.random);
    this.next();
  }

  private get totalRounds(): number {
    return this.pairs.length;
  }

  private next(): void {
    this.round++;
    if (this.round > this.totalRounds) return this.finish();
    const players = this.ctx.connectedPlayers();
    if (players.length < 2) return this.finish();
    const pair = this.pairs[this.round - 1];
    const flip = this.ctx.random() < 0.5;
    this.majority = flip ? pair[1] : pair[0];
    this.odd = flip ? pair[0] : pair[1];
    // Fair rotation: prefer players who have been the odd one least often.
    const least = Math.min(...players.map((p) => this.oddCount.get(p.id) ?? 0));
    const candidates = players.filter((p) => (this.oddCount.get(p.id) ?? 0) === least);
    this.oddId = candidates[Math.floor(this.ctx.random() * candidates.length)].id;
    this.oddCount.set(this.oddId, least + 1);
    const oddPlayer = players.find((p) => p.id === this.oddId)!;
    this.oddSeat = { nickname: oddPlayer.nickname, color: oddPlayer.color };
    this.words = new Map(players.map((p) => [p.id, p.id === this.oddId ? this.odd : this.majority]));
    this.clues.clear();
    this.votes.clear();
    this.reveal = null;
    this.phase = 'clue';
    this.deadline = this.ctx.now() + this.clueMs;
    this.ctx.clearTimer(this.timer);
    this.timer = this.ctx.setTimer(this.clueMs, () => this.closeClues());
    this.ctx.sync();
  }

  handleInput(playerId: string, type: string, payload: unknown): void {
    const p = (payload ?? {}) as { round?: unknown; text?: unknown; playerId?: unknown };
    if (p.round !== this.round || !this.words.has(playerId)) return;
    if (this.deadline === null || this.ctx.now() > this.deadline) return;
    if (type === 'clue' && this.phase === 'clue') {
      if (this.clues.has(playerId)) return;
      const text = cleanText(p.text, ODD_CLUE_MAX);
      if (!validClue(text, this.words.get(playerId)!)) return;
      this.clues.set(playerId, text);
      this.ctx.sync();
      if (this.everyone((id) => this.clues.has(id))) this.closeClues();
    } else if (type === 'vote' && this.phase === 'vote') {
      if (this.votes.has(playerId) || typeof p.playerId !== 'string' || p.playerId === playerId || !this.words.has(p.playerId)) return;
      this.votes.set(playerId, p.playerId);
      this.ctx.sync();
      if (this.everyone((id) => this.votes.has(id))) this.finishRound(false);
    }
  }

  private everyone(done: (id: string) => boolean): boolean {
    return [...this.words.keys()].every((id) => !this.ctx.player(id)?.connected || done(id));
  }

  private closeClues(): void {
    if (this.phase !== 'clue') return;
    this.ctx.clearTimer(this.timer);
    this.phase = 'vote';
    this.deadline = this.ctx.now() + this.voteMs;
    this.timer = this.ctx.setTimer(this.voteMs, () => this.finishRound(false));
    this.ctx.sync();
  }

  private finishRound(oddLeft: boolean): void {
    if (this.phase === 'reveal') return;
    this.ctx.clearTimer(this.timer);
    const counts = new Map<string, number>();
    for (const target of this.votes.values()) counts.set(target, (counts.get(target) ?? 0) + 1);
    const oddVotes = counts.get(this.oddId) ?? 0;
    const caught = oddLeft || (oddVotes > 0 && [...counts.entries()].every(([id, n]) => id === this.oddId || n < oddVotes));
    const points = new Map<string, number>();
    const add = (id: string, n: number) => points.set(id, (points.get(id) ?? 0) + n);
    if (!oddLeft) {
      for (const id of this.words.keys()) {
        if (id === this.oddId) {
          if (!caught) add(id, ODD_ESCAPE_POINTS);
        } else if (caught) add(id, TEAM_CATCH_POINTS);
      }
      for (const [voter, target] of this.votes) if (target === this.oddId && voter !== this.oddId) add(voter, RIGHT_VOTE_POINTS);
      if (!caught) this.escapes.set(this.oddId, (this.escapes.get(this.oddId) ?? 0) + 1);
    }
    for (const [id, n] of points) this.ctx.scores.award(id, n);
    this.reveal = {
      majorityWord: this.majority,
      oddWord: this.odd,
      oddId: this.oddId,
      oddName: this.oddSeat.nickname,
      oddColor: this.oddSeat.color,
      caught,
      oddLeft,
      votes: [...counts.entries()].map(([playerId, votes]) => ({ playerId, votes })),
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
    if (type !== 'skip') return;
    if (this.phase === 'clue') this.closeClues();
    else if (this.phase === 'vote') this.finishRound(false);
    else {
      this.ctx.clearTimer(this.timer);
      this.advance();
    }
  }

  onPlayerConnectionChanged(): void {
    if (this.phase === 'clue' && this.everyone((id) => this.clues.has(id))) this.closeClues();
    else if (this.phase === 'vote' && this.everyone((id) => this.votes.has(id))) this.finishRound(false);
  }

  onPlayerRemoved(playerId: string): void {
    if (!this.words.has(playerId)) return;
    if (playerId === this.oddId && this.phase !== 'reveal') return this.finishRound(true);
    this.words.delete(playerId);
    this.clues.delete(playerId);
    this.votes.delete(playerId);
    for (const [voter, target] of this.votes) if (target === playerId) this.votes.delete(voter);
    this.onPlayerConnectionChanged();
  }

  private finish(): void {
    const highlights: string[] = [];
    const best = [...this.escapes.entries()].sort((a, b) => b[1] - a[1])[0];
    if (best) highlights.push(`Master of disguise: ${this.ctx.player(best[0])?.nickname ?? 'Someone'} (escaped ${best[1]} time${best[1] === 1 ? '' : 's'})`);
    this.ctx.finish(highlights);
  }

  private publicClues(): OddClue[] {
    if (this.phase === 'clue') return [];
    return [...this.words.keys()].flatMap((id) => {
      const pl = this.ctx.player(id);
      return pl ? [{ playerId: id, nickname: pl.nickname, color: pl.color, clue: this.clues.get(id) ?? null }] : [];
    });
  }

  hostView(): OddOneOutHostView {
    return {
      game: 'odd-one-out',
      phase: this.phase,
      round: this.round,
      totalRounds: this.totalRounds,
      clueTime: this.clueMs / 1000,
      voteTime: this.voteMs / 1000,
      deadline: this.deadline,
      cluedIds: [...this.clues.keys()],
      votedIds: [...this.votes.keys()],
      eligibleCount: [...this.words.keys()].filter((id) => this.ctx.player(id)?.connected).length,
      clues: this.publicClues(),
      reveal: this.reveal,
      leaderboard: this.ctx.scores.leaderboard(),
      serverNow: this.ctx.now(),
    };
  }

  playerView(playerId: string): OddOneOutPlayerView {
    return {
      game: 'odd-one-out',
      phase: this.phase,
      round: this.round,
      totalRounds: this.totalRounds,
      word: this.words.get(playerId) ?? null,
      deadline: this.deadline,
      myClue: this.clues.get(playerId) ?? null,
      clues: this.publicClues(),
      myVote: this.votes.get(playerId) ?? null,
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

export const oddOneOut: GameModule = {
  meta: getGameMeta('odd-one-out')!,
  inputRateLimit: { perSecond: 3, burst: 6 },
  create: (ctx) => new OddOneOut(ctx),
};
