import type { LeaderboardEntry } from '../room';

export type OddOneOutPhase = 'clue' | 'vote' | 'reveal';

export interface OddClue {
  playerId: string;
  nickname: string;
  color: string;
  clue: string | null;
}

export interface OddOneOutReveal {
  majorityWord: string;
  oddWord: string;
  oddId: string;
  oddName: string;
  oddColor: string;
  caught: boolean;
  oddLeft: boolean;
  votes: { playerId: string; votes: number }[];
  points: { playerId: string; points: number }[];
}

export interface OddOneOutHostView {
  game: 'odd-one-out';
  phase: OddOneOutPhase;
  round: number;
  totalRounds: number;
  clueTime: number;
  voteTime: number;
  deadline: number | null;
  cluedIds: string[];
  votedIds: string[];
  eligibleCount: number;
  /** Vote and reveal only. */
  clues: OddClue[];
  reveal: OddOneOutReveal | null;
  leaderboard: LeaderboardEntry[];
  serverNow: number;
}

export interface OddOneOutPlayerView {
  game: 'odd-one-out';
  phase: OddOneOutPhase;
  round: number;
  totalRounds: number;
  /** Null for players who joined mid-round. */
  word: string | null;
  deadline: number | null;
  myClue: string | null;
  clues: OddClue[];
  myVote: string | null;
  reveal: OddOneOutReveal | null;
  myPoints: number;
  score: number;
  rank: number | null;
  serverNow: number;
}

export const ODD_CLUE_MAX = 24;
