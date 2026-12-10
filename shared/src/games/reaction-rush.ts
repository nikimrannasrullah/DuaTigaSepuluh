import type { LeaderboardEntry } from '../room';

export type ReactionPhase = 'ready' | 'go' | 'results' | 'leaderboard';

export interface ReactionResult {
  playerId: string;
  nickname: string;
  color: string;
  timeMs: number | null;
  falseStart: boolean;
  points: number;
  rank: number | null;
}

export interface ReactionHostView {
  game: 'reaction-rush';
  phase: ReactionPhase;
  round: number;
  totalRounds: number;
  tappedIds: string[];
  falseStartIds: string[];
  eligibleCount: number;
  results: ReactionResult[] | null;
  leaderboard: LeaderboardEntry[];
  serverNow: number;
}

export interface ReactionPlayerView {
  game: 'reaction-rush';
  phase: ReactionPhase;
  round: number;
  totalRounds: number;
  status: 'waiting' | 'go' | 'tapped' | 'false_start' | 'missed';
  timeMs: number | null;
  points: number;
  rank: number | null;
  score: number;
  serverNow: number;
}

/** `early` = the phone was not showing green when tapped. `clientMs` = phone-measured time from green to tap. */
export type ReactionInput = { type: 'tap'; round: number; early: boolean; clientMs?: number };
