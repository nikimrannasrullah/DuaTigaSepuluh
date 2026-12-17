import type { LeaderboardEntry } from '../room';

/** Misfit: four items, three share something, tap the one that does not belong. */
export type MisfitPhase = 'question' | 'reveal';

export interface MisfitReveal {
  correctIndex: number;
  /** Why the odd one is odd, e.g. "The others are all planets." */
  reason: string;
  distribution: number[];
  results: { playerId: string; nickname: string; color: string; correct: boolean; points: number }[];
}

export interface MisfitHostView {
  game: 'misfit';
  phase: MisfitPhase;
  round: number;
  totalRounds: number;
  items: string[];
  questionTime: number;
  deadline: number | null;
  answeredIds: string[];
  eligibleCount: number;
  reveal: MisfitReveal | null;
  /** Running totals, shown next to each reveal. */
  leaderboard: LeaderboardEntry[];
  serverNow: number;
}

export interface MisfitPlayerView {
  game: 'misfit';
  phase: MisfitPhase;
  round: number;
  totalRounds: number;
  items: string[];
  deadline: number | null;
  myChoice: number | null;
  result: { correct: boolean; points: number; correctText: string; reason: string } | null;
  score: number;
  rank: number | null;
  serverNow: number;
}
