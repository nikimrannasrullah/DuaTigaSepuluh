import type { LeaderboardEntry } from '../room';

/** Most Likely To: everyone votes for the player who best fits a silly prompt; siding with the crowd scores. */
export type MostLikelyPhase = 'vote' | 'reveal';

export interface MostLikelyTally {
  playerId: string;
  nickname: string;
  color: string;
  votes: number;
  /** Who voted for this player (shown after the reveal). */
  voters: { playerId: string; nickname: string; color: string }[];
}

export interface MostLikelyHostView {
  game: 'most-likely';
  phase: MostLikelyPhase;
  round: number;
  totalRounds: number;
  prompt: string;
  voteTime: number;
  deadline: number | null;
  votedIds: string[];
  eligibleCount: number;
  /** Most votes first; only after the reveal. */
  tally: MostLikelyTally[] | null;
  /** Players who got the most votes. */
  winnerIds: string[];
  /** Running totals, shown next to each reveal. */
  leaderboard: LeaderboardEntry[];
  serverNow: number;
}

export interface MostLikelyPlayerView {
  game: 'most-likely';
  phase: MostLikelyPhase;
  round: number;
  totalRounds: number;
  prompt: string;
  deadline: number | null;
  /** Players this player can vote for (everyone in the round except themselves). */
  candidates: { playerId: string; nickname: string; color: string }[];
  myVote: string | null;
  result: { withCrowd: boolean; votesForMe: number; points: number; winners: string[] } | null;
  score: number;
  rank: number | null;
  serverNow: number;
}
