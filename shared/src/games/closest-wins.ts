import type { LeaderboardEntry } from '../room';

export type ClosestWinsPhase = 'question' | 'reveal' | 'leaderboard';

export interface ClosestWinsQuestion {
  id: string;
  text: string;
  category: string;
  unit?: string;
}

export interface ClosestWinsResult {
  playerId: string;
  nickname: string;
  color: string;
  guess: number;
  /** Absolute distance from the answer. */
  diff: number;
  place: number;
  points: number;
  exact: boolean;
}

export interface ClosestWinsReveal {
  answer: number;
  explanation?: string;
  results: ClosestWinsResult[];
}

export interface ClosestWinsHostView {
  game: 'closest-wins';
  phase: ClosestWinsPhase;
  round: number;
  totalRounds: number;
  question: ClosestWinsQuestion;
  questionTime: number;
  deadline: number | null;
  answeredIds: string[];
  eligibleCount: number;
  reveal: ClosestWinsReveal | null;
  leaderboard: LeaderboardEntry[];
  serverNow: number;
}

export interface ClosestWinsPlayerView {
  game: 'closest-wins';
  phase: ClosestWinsPhase;
  round: number;
  totalRounds: number;
  question: ClosestWinsQuestion;
  deadline: number | null;
  myGuess: number | null;
  result: { answer: number; place: number | null; points: number; diff: number | null } | null;
  score: number;
  rank: number | null;
  serverNow: number;
}
