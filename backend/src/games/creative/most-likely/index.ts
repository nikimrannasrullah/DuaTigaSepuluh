import { getGameMeta, type MostLikelyHostView, type MostLikelyPhase, type MostLikelyPlayerView, type MostLikelyTally } from '@dts/shared';
import type { GameContext, GameInstance, GameModule } from '../../../game-engine/types.js';
import { drawFresh } from '../../common/random.js';
import { MOST_LIKELY_PROMPTS } from './prompts.js';

export const REVEAL_MS = 7000;
export const CROWD_POINTS = 300;
export const TITLE_POINTS = 150;

class MostLikely implements GameInstance {
  private round = 0;
  private readonly totalRounds: number;
  private readonly voteMs: number;
  private readonly prompts: string[];
  private phase: MostLikelyPhase = 'vote';
  private deadline: number | null = null;
  /** Players who can be voted for this round. */
  private candidates: string[] = [];
  private votes = new Map<string, string>();
  private eligible = new Set<string>();
  private tally: MostLikelyTally[] | null = null;
  private winners: string[] = [];
  private roundPoints = new Map<string, number>();
  private timer: number | null = null;
  private titles = new Map<string, number>();

  constructor(private readonly ctx: GameContext) {
    this.totalRounds = Number(ctx.settings.rounds);
    this.voteMs = Number(ctx.settings.voteTime) * 1000;
    this.prompts = drawFresh(MOST_LIKELY_PROMPTS, this.totalRounds, ctx.random, ctx.roomCode, 'most-likely');
  }

  start(): void {
    this.next();
  }

  private next(): void {
    this.round++;
    if (this.round > this.totalRounds) return this.finish();
    this.phase = 'vote';
    this.votes.clear();
    this.tally = null;
    this.winners = [];
    this.roundPoints.clear();
    const connected = this.ctx.connectedPlayers().map((p) => p.id);
    this.candidates = connected;
    this.eligible = new Set(connected);
    this.deadline = this.ctx.now() + this.voteMs;
    this.timer = this.ctx.setTimer(this.voteMs, () => this.close());
    this.ctx.sync();
  }

  handleInput(playerId: string, type: string, payload: unknown): void {
    if (type !== 'vote' || this.phase !== 'vote') return;
    const p = (payload ?? {}) as { round?: unknown; target?: unknown };
    if (p.round !== this.round || this.votes.has(playerId) || typeof p.target !== 'string') return;
    if (p.target === playerId || !this.candidates.includes(p.target)) return;
    if (this.deadline === null || this.ctx.now() > this.deadline) return;
    this.eligible.add(playerId);
    this.votes.set(playerId, p.target);
    this.ctx.sync();
    if (this.allIn()) this.close();
  }

  private allIn(): boolean {
    const active = [...this.eligible].filter((id) => this.ctx.player(id)?.connected);
    return this.votes.size > 0 && active.every((id) => this.votes.has(id));
  }

  private who(id: string) {
    const pl = this.ctx.player(id);
    return { playerId: id, nickname: pl?.nickname ?? 'Someone', color: pl?.color ?? '#8B5CF6' };
  }

  private close(): void {
    if (this.phase !== 'vote') return;
    this.ctx.clearTimer(this.timer);
    const counts = new Map<string, string[]>();
    for (const [voter, target] of this.votes) counts.set(target, [...(counts.get(target) ?? []), voter]);
    const top = Math.max(0, ...[...counts.values()].map((v) => v.length));
    this.winners = top > 0 ? [...counts.entries()].filter(([, v]) => v.length === top).map(([id]) => id) : [];
    const add = (id: string, pts: number) => this.roundPoints.set(id, (this.roundPoints.get(id) ?? 0) + pts);
    for (const [voter, target] of this.votes) if (this.winners.includes(target)) add(voter, CROWD_POINTS);
    for (const w of this.winners) {
      add(w, TITLE_POINTS);
      this.titles.set(w, (this.titles.get(w) ?? 0) + 1);
    }
    for (const [id, pts] of this.roundPoints) this.ctx.scores.award(id, pts);
    this.tally = this.candidates
      .filter((id) => this.ctx.player(id))
      .map((id) => ({ ...this.who(id), votes: counts.get(id)?.length ?? 0, voters: (counts.get(id) ?? []).map((v) => this.who(v)) }))
      .sort((a, b) => b.votes - a.votes || a.nickname.localeCompare(b.nickname));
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
    if (this.phase === 'vote') this.close();
    else this.advance();
  }

  onPlayerConnectionChanged(): void {
    if (this.phase === 'vote' && this.allIn()) this.close();
  }

  onPlayerRemoved(playerId: string): void {
    this.eligible.delete(playerId);
    this.candidates = this.candidates.filter((id) => id !== playerId);
    if (this.phase === 'vote') {
      this.votes.delete(playerId);
      for (const [voter, target] of [...this.votes]) if (target === playerId) this.votes.delete(voter);
      if (this.allIn()) this.close();
    }
  }

  private finish(): void {
    const best = [...this.titles.entries()].sort((a, b) => b[1] - a[1])[0];
    const name = best ? this.ctx.player(best[0])?.nickname : null;
    this.ctx.finish(best && name ? [`Crowd favourite: ${name} (picked most ${best[1]} time${best[1] === 1 ? '' : 's'})`] : []);
  }

  hostView(): MostLikelyHostView {
    return {
      game: 'most-likely',
      phase: this.phase,
      round: this.round,
      totalRounds: this.totalRounds,
      prompt: this.prompts[this.round - 1] ?? '',
      voteTime: this.voteMs / 1000,
      deadline: this.deadline,
      votedIds: [...this.votes.keys()],
      eligibleCount: [...this.eligible].filter((id) => this.ctx.player(id)?.connected).length,
      tally: this.phase === 'reveal' ? this.tally : null,
      winnerIds: this.phase === 'reveal' ? this.winners : [],
      leaderboard: this.ctx.scores.leaderboard(),
      serverNow: this.ctx.now(),
    };
  }

  playerView(playerId: string): MostLikelyPlayerView {
    const vote = this.votes.get(playerId) ?? null;
    return {
      game: 'most-likely',
      phase: this.phase,
      round: this.round,
      totalRounds: this.totalRounds,
      prompt: this.prompts[this.round - 1] ?? '',
      deadline: this.deadline,
      candidates: this.candidates.filter((id) => id !== playerId && this.ctx.player(id)).map((id) => this.who(id)),
      myVote: vote,
      result:
        this.phase === 'reveal'
          ? {
              withCrowd: !!vote && this.winners.includes(vote),
              votesForMe: this.tally?.find((t) => t.playerId === playerId)?.votes ?? 0,
              points: this.roundPoints.get(playerId) ?? 0,
              winners: this.winners.map((id) => this.who(id).nickname),
            }
          : null,
      score: this.ctx.scores.get(playerId),
      rank: this.ctx.scores.rankOf(playerId),
      serverNow: this.ctx.now(),
    };
  }

  dispose(): void {
    this.ctx.clearTimer(this.timer);
  }
}

export const mostLikely: GameModule = {
  meta: getGameMeta('most-likely')!,
  inputRateLimit: { perSecond: 3, burst: 6 },
  create: (ctx) => new MostLikely(ctx),
};
