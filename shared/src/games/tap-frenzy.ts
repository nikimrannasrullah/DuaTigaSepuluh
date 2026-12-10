import type { LeaderboardEntry } from '../room';

export type TapFrenzyPhase = 'ready' | 'tapping' | 'results' | 'leaderboard';
/** tap: every tap counts. alternate: only alternating left/right taps count. */
export type TapFrenzyMode = 'tap' | 'alternate';

/** Highest tap rate the server accepts. Faster input is capped, so autoclickers gain nothing. */
export const TAP_MAX_PER_SECOND = 18;

export interface TapFrenzyResult {
  playerId: string;
  nickname: string;
  color: string;
  taps: number;
  place: number;
  points: number;
}

export interface TapFrenzyHostView {
  game: 'tap-frenzy';
  phase: TapFrenzyPhase;
  round: number;
  totalRounds: number;
  mode: TapFrenzyMode;
  roundTime: number;
  /** When tapping starts (ready phase) or ends (tapping phase). */
  deadline: number | null;
  /** Live counts while tapping, highest first. */
  live: { playerId: string; nickname: string; color: string; taps: number }[];
  results: TapFrenzyResult[] | null;
  leaderboard: LeaderboardEntry[];
  serverNow: number;
}

export interface TapFrenzyPlayerView {
  game: 'tap-frenzy';
  phase: TapFrenzyPhase;
  round: number;
  totalRounds: number;
  mode: TapFrenzyMode;
  deadline: number | null;
  /** Taps the server has counted for this player this round. */
  taps: number;
  /** For alternate mode: which side must be tapped next. */
  nextSide: 'left' | 'right' | null;
  result: { taps: number; place: number; points: number } | null;
  score: number;
  rank: number | null;
  serverNow: number;
}
