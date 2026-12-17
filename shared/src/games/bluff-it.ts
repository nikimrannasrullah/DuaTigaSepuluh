import type { LeaderboardEntry } from '../room';

/** Bluff It: write a fake answer for a true fact, then find the real one among everyone's fakes. */
export type BluffItPhase = 'write' | 'pick' | 'reveal';

export const BLUFF_MAX_LENGTH = 40;

export interface BluffOption {
  /** Anonymous id to pick by. */
  id: string;
  text: string;
}

export interface BluffRevealOption {
  id: string;
  text: string;
  truth: boolean;
  /** Who wrote this fake (several if they wrote the same thing). Empty for the truth. */
  authors: { playerId: string; nickname: string; color: string }[];
  /** Who picked this option. */
  pickedBy: { playerId: string; nickname: string; color: string }[];
}

export interface BluffItHostView {
  game: 'bluff-it';
  phase: BluffItPhase;
  round: number;
  totalRounds: number;
  /** The fact with "____" where the answer goes. */
  fact: string;
  writeTime: number;
  voteTime: number;
  deadline: number | null;
  submittedIds: string[];
  pickedIds: string[];
  eligibleCount: number;
  options: BluffOption[] | null;
  reveal: { truth: string; options: BluffRevealOption[]; points: { playerId: string; nickname: string; color: string; points: number }[] } | null;
  /** Running totals, shown next to each reveal. */
  leaderboard: LeaderboardEntry[];
  serverNow: number;
}

export interface BluffItPlayerView {
  game: 'bluff-it';
  phase: BluffItPhase;
  round: number;
  totalRounds: number;
  fact: string;
  deadline: number | null;
  myFake: string | null;
  /** Options this player may pick (never their own fake). */
  options: BluffOption[] | null;
  myPick: string | null;
  result: { foundTruth: boolean; fooled: number; points: number; truth: string } | null;
  score: number;
  rank: number | null;
  serverNow: number;
}
