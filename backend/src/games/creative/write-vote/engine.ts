import { cleanText, type LeaderboardEntry, type WriteVoteEntry, type WriteVotePhase, type WriteVoteResult } from '@dts/shared';
import type { GameContext, GameInstance } from '../../../game-engine/types.js';
import { newId } from '../../../players/player.js';

export const REVEAL_MS = 8000;
export const LEADERBOARD_MS = 5000;
export const POINTS_PER_VOTE = 200;
export const WINNER_BONUS = 300;

interface Submission {
  id: string;
  text: string;
  at: number;
}

/**
 * Shared engine for "everyone writes, everyone votes" games (Caption Battle, Story Chain).
 * Authors stay anonymous until the reveal; nobody can vote for their own entry; votes are counted on the server.
 */
export abstract class WriteVoteGame implements GameInstance {
  protected round = 0;
  protected readonly totalRounds: number;
  protected readonly writeMs: number;
  protected readonly voteMs: number;
  protected phase: WriteVotePhase = 'write';
  protected deadline: number | null = null;
  protected submissions = new Map<string, Submission>();
  protected votes = new Map<string, string>();
  protected eligible = new Set<string>();
  protected entries: WriteVoteEntry[] = [];
  protected results: WriteVoteResult[] | null = null;
  protected timer: number | null = null;
  protected totalVotes = new Map<string, number>();

  protected abstract readonly maxLength: number;

  constructor(protected readonly ctx: GameContext) {
    this.totalRounds = Number(ctx.settings.rounds);
    this.writeMs = Number(ctx.settings.writeTime) * 1000;
    this.voteMs = Number(ctx.settings.voteTime) * 1000;
  }

  abstract start(): void | Promise<void>;
  /** Called once a round's winning entry is known (null if nobody wrote anything). */
  protected onWinner(_winner: WriteVoteResult | null): void {}
  /** Called after the last round's leaderboard; default ends the game. */
  protected afterLastRound(): void {
    this.finish();
  }

  protected beginRound(): void {
    this.round++;
    this.phase = 'write';
    this.submissions.clear();
    this.votes.clear();
    this.entries = [];
    this.results = null;
    this.eligible = new Set(this.ctx.connectedPlayers().map((p) => p.id));
    this.deadline = this.ctx.now() + this.writeMs;
    this.timer = this.ctx.setTimer(this.writeMs, () => this.closeWriting());
    this.ctx.sync();
  }

  handleInput(playerId: string, type: string, payload: unknown): void {
    const p = (payload ?? {}) as { round?: unknown; text?: unknown; id?: unknown };
    if (p.round !== this.round) return;
    if (this.deadline === null || this.ctx.now() > this.deadline) return;
    if (type === 'submit' && this.phase === 'write') {
      const text = cleanText(p.text, this.maxLength);
      if (text.length < 2 || this.submissions.has(playerId)) return;
      this.eligible.add(playerId);
      this.submissions.set(playerId, { id: newId(), text, at: this.ctx.now() });
      this.ctx.sync();
      if (this.everyone((id) => this.submissions.has(id))) this.closeWriting();
    } else if (type === 'vote' && this.phase === 'vote') {
      if (this.votes.has(playerId) || typeof p.id !== 'string') return;
      const target = [...this.submissions.entries()].find(([, s]) => s.id === p.id);
      if (!target || target[0] === playerId) return; // unknown entry or own entry
      this.votes.set(playerId, p.id);
      this.ctx.sync();
      if (this.everyone((id) => this.votes.has(id) || !this.canVote(id))) this.closeVoting();
    }
  }

  private everyone(done: (id: string) => boolean): boolean {
    return [...this.eligible].every((id) => !this.ctx.player(id)?.connected || done(id));
  }

  /** A player can vote if at least one entry is not their own. */
  protected canVote(playerId: string): boolean {
    return [...this.submissions.keys()].some((author) => author !== playerId);
  }

  private shuffle<T>(arr: T[]): T[] {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(this.ctx.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  private closeWriting(): void {
    if (this.phase !== 'write') return;
    this.ctx.clearTimer(this.timer);
    this.entries = this.shuffle([...this.submissions.values()].map((s) => ({ id: s.id, text: s.text })));
    if (this.submissions.size < 2) return this.closeVoting(); // nothing to vote between
    this.phase = 'vote';
    this.deadline = this.ctx.now() + this.voteMs;
    this.timer = this.ctx.setTimer(this.voteMs, () => this.closeVoting());
    this.ctx.sync();
  }

  private closeVoting(): void {
    if (this.phase === 'reveal' || this.phase === 'leaderboard') return;
    this.ctx.clearTimer(this.timer);
    const counts = new Map<string, number>();
    for (const id of this.votes.values()) counts.set(id, (counts.get(id) ?? 0) + 1);
    const top = Math.max(0, ...counts.values());
    const rows: WriteVoteResult[] = [];
    for (const [authorId, s] of this.submissions) {
      const author = this.ctx.player(authorId);
      if (!author) continue;
      const votes = counts.get(s.id) ?? 0;
      rows.push({ id: s.id, text: s.text, authorId, authorName: author.nickname, authorColor: author.color, votes, points: 0, winner: false });
    }
    // Winner: most votes; ties go to the entry written first. A lone entry wins by default.
    rows.sort((a, b) => b.votes - a.votes || this.submissions.get(a.authorId)!.at - this.submissions.get(b.authorId)!.at);
    if (rows.length > 0 && (top > 0 || rows.length === 1)) rows[0].winner = true;
    for (const r of rows) {
      r.points = r.votes * POINTS_PER_VOTE + (r.winner && rows.length > 1 ? WINNER_BONUS : 0);
      if (r.points) this.ctx.scores.award(r.authorId, r.points);
      this.totalVotes.set(r.authorId, (this.totalVotes.get(r.authorId) ?? 0) + r.votes);
    }
    this.results = rows;
    this.onWinner(rows.find((r) => r.winner) ?? null);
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
      if (this.round >= this.totalRounds) this.afterLastRound();
      else this.nextRound();
    });
  }

  /** Subclasses prepare their round content, then call beginRound(). */
  protected abstract nextRound(): void;

  handleHostAction(type: string): void {
    if (type !== 'skip') return;
    if (this.phase === 'write') this.closeWriting();
    else if (this.phase === 'vote') this.closeVoting();
    else if (this.phase === 'reveal') {
      this.ctx.clearTimer(this.timer);
      this.showLeaderboard();
    } else if (this.phase === 'leaderboard') {
      this.ctx.clearTimer(this.timer);
      this.ctx.scores.commitRound();
      if (this.round >= this.totalRounds) this.afterLastRound();
      else this.nextRound();
    } else if (this.phase === 'story') {
      this.ctx.clearTimer(this.timer);
      this.finish();
    }
  }

  onPlayerConnectionChanged(): void {
    if (this.phase === 'write' && this.submissions.size > 0 && this.everyone((id) => this.submissions.has(id))) this.closeWriting();
    else if (this.phase === 'vote' && this.everyone((id) => this.votes.has(id) || !this.canVote(id))) this.closeVoting();
  }

  onPlayerRemoved(playerId: string): void {
    this.eligible.delete(playerId);
    this.votes.delete(playerId);
    this.onPlayerConnectionChanged();
  }

  protected finish(): void {
    const best = [...this.totalVotes.entries()].sort((a, b) => b[1] - a[1])[0];
    const extra = this.highlights();
    this.ctx.finish([...(best && best[1] > 0 ? [`Crowd favourite: ${this.ctx.player(best[0])?.nickname ?? 'Someone'} (${best[1]} vote${best[1] === 1 ? '' : 's'})`] : []), ...extra]);
  }

  protected highlights(): string[] {
    return [];
  }

  protected baseHost() {
    return {
      phase: this.phase,
      round: this.round,
      totalRounds: this.totalRounds,
      deadline: this.deadline,
      writeTime: this.writeMs / 1000,
      voteTime: this.voteMs / 1000,
      submittedIds: [...this.submissions.keys()],
      votedIds: [...this.votes.keys()],
      eligibleCount: [...this.eligible].filter((id) => this.ctx.player(id)?.connected).length,
      entries: this.phase === 'vote' ? this.entries : null,
      results: this.phase === 'reveal' || this.phase === 'leaderboard' ? this.results : null,
      leaderboard: this.ctx.scores.leaderboard() as LeaderboardEntry[],
      serverNow: this.ctx.now(),
    };
  }

  protected basePlayer(playerId: string) {
    const mine = this.submissions.get(playerId);
    const myResult = this.results?.find((r) => r.authorId === playerId);
    const revealed = this.phase === 'reveal' || this.phase === 'leaderboard';
    return {
      phase: this.phase,
      round: this.round,
      totalRounds: this.totalRounds,
      deadline: this.deadline,
      mySubmission: mine?.text ?? null,
      entries: this.phase === 'vote' ? this.entries.filter((e) => e.id !== mine?.id) : null,
      myVote: this.votes.get(playerId) ?? null,
      result: revealed ? { votes: myResult?.votes ?? 0, points: myResult?.points ?? 0, winner: !!myResult?.winner } : null,
      score: this.ctx.scores.get(playerId),
      rank: this.ctx.scores.rankOf(playerId),
      serverNow: this.ctx.now(),
    };
  }

  abstract hostView(): unknown;
  abstract playerView(playerId: string): unknown;

  dispose(): void {
    this.ctx.clearTimer(this.timer);
  }
}
