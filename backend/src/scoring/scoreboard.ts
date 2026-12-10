import type { LeaderboardEntry } from '@dts/shared';

export interface ScorePlayer {
  id: string;
  nickname: string;
  color: string;
}

/**
 * Server-side score keeping. Scores only ever change through `award`, which is called by game logic on the server.
 * Clients never report scores.
 */
export class Scoreboard {
  private scores = new Map<string, number>();
  private roundDelta = new Map<string, number>();
  private lastRanks = new Map<string, number>();

  constructor(private readonly roster: () => ScorePlayer[]) {}

  get(playerId: string): number {
    return this.scores.get(playerId) ?? 0;
  }

  /** Add (or with a negative value, subtract) points. Totals never drop below zero. */
  award(playerId: string, points: number): number {
    const p = Math.round(points);
    const before = this.get(playerId);
    const after = Math.max(0, before + p);
    this.scores.set(playerId, after);
    this.roundDelta.set(playerId, (this.roundDelta.get(playerId) ?? 0) + (after - before));
    return after - before;
  }

  remove(playerId: string): void {
    this.scores.delete(playerId);
    this.roundDelta.delete(playerId);
    this.lastRanks.delete(playerId);
  }

  /** Standard competition ranking (1, 2, 2, 4). Ties broken by nickname for a stable display order. */
  leaderboard(): LeaderboardEntry[] {
    const rows = this.roster().map((p) => ({ p, score: this.get(p.id) }));
    rows.sort((a, b) => b.score - a.score || a.p.nickname.localeCompare(b.p.nickname));
    let rank = 0;
    let prevScore = Number.NaN;
    return rows.map((r, i) => {
      if (r.score !== prevScore) {
        rank = i + 1;
        prevScore = r.score;
      }
      return {
        playerId: r.p.id,
        nickname: r.p.nickname,
        color: r.p.color,
        score: r.score,
        rank,
        previousRank: this.lastRanks.get(r.p.id),
        delta: this.roundDelta.get(r.p.id) ?? 0,
      };
    });
  }

  rankOf(playerId: string): number | null {
    return this.leaderboard().find((e) => e.playerId === playerId)?.rank ?? null;
  }

  /** Call at the end of a round: remembers ranks for movement arrows and resets round deltas. */
  commitRound(): void {
    for (const e of this.leaderboard()) this.lastRanks.set(e.playerId, e.rank);
    this.roundDelta.clear();
  }

  reset(): void {
    this.scores.clear();
    this.roundDelta.clear();
    this.lastRanks.clear();
  }
}

/**
 * Rank items by a numeric key (lower is better) with ties sharing a place, e.g. times 180,180,200 -> places 1,1,3.
 */
export function placeRank<T>(items: T[], key: (t: T) => number): { item: T; place: number }[] {
  const sorted = [...items].sort((a, b) => key(a) - key(b));
  let place = 0;
  let prev = Number.NaN;
  return sorted.map((item, i) => {
    const k = key(item);
    if (k !== prev) {
      place = i + 1;
      prev = k;
    }
    return { item, place };
  });
}
