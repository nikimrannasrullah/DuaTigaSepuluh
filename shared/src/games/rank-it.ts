import type { LeaderboardEntry } from '../room';

/** Rank It: put four items in order (by size, age, speed…). */
export type RankItPhase = 'question' | 'reveal';

export interface RankItReveal {
  /** Item indexes in the correct order. */
  order: number[];
  /** Display value for each item (same indexes as `items`), e.g. "1903". */
  values: string[];
  results: { playerId: string; nickname: string; color: string; correctPlaces: number; perfect: boolean; points: number }[];
}

export interface RankItHostView {
  game: 'rank-it';
  phase: RankItPhase;
  round: number;
  totalRounds: number;
  /** e.g. "Oldest to newest". */
  prompt: string;
  /** Label for the first and last places, e.g. ["Oldest", "Newest"]. */
  ends: [string, string];
  items: string[];
  questionTime: number;
  deadline: number | null;
  answeredIds: string[];
  eligibleCount: number;
  reveal: RankItReveal | null;
  /** Running totals, shown next to each reveal. */
  leaderboard: LeaderboardEntry[];
  serverNow: number;
}

export interface RankItPlayerView {
  game: 'rank-it';
  phase: RankItPhase;
  round: number;
  totalRounds: number;
  prompt: string;
  ends: [string, string];
  items: string[];
  deadline: number | null;
  myOrder: number[] | null;
  result: { correctPlaces: number; perfect: boolean; points: number; order: number[]; values: string[] } | null;
  score: number;
  rank: number | null;
  serverNow: number;
}
