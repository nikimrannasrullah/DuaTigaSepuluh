import type { LeaderboardEntry } from '../room';

export type HiveMindPhase = 'answer' | 'review' | 'reveal';

export interface HiveMember {
  playerId: string;
  nickname: string;
  color: string;
  /** What the player actually typed. */
  text: string;
}

export interface HiveGroup {
  id: string;
  /** Display label (the first answer written in the group). */
  label: string;
  members: HiveMember[];
  /** Points each member scores (reveal only). */
  points: number;
  top: boolean;
}

export interface HiveMindHostView {
  game: 'hive-mind';
  phase: HiveMindPhase;
  round: number;
  totalRounds: number;
  prompt: string;
  answerTime: number;
  reviewTime: number;
  deadline: number | null;
  answeredIds: string[];
  eligibleCount: number;
  /** Review and reveal only, biggest first. */
  groups: HiveGroup[];
  leaderName: string | null;
  leaderboard: LeaderboardEntry[];
  serverNow: number;
}

export interface HiveMindPlayerView {
  game: 'hive-mind';
  phase: HiveMindPhase;
  round: number;
  totalRounds: number;
  prompt: string;
  deadline: number | null;
  myAnswer: string | null;
  /** The leader merges groups during review. */
  isLeader: boolean;
  groups: HiveGroup[];
  myGroupId: string | null;
  myPoints: number;
  score: number;
  rank: number | null;
  serverNow: number;
}

/** Points per player in your group (groups of one score nothing). */
export const HIVE_POINTS_PER_MATCH = 100;
export const HIVE_TOP_BONUS = 200;
export const HIVE_MAX_ANSWER = 40;
