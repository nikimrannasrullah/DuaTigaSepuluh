import type { LeaderboardEntry } from '../room';

export type PatternMemoryPhase = 'show' | 'input' | 'results' | 'leaderboard';

export const PATTERN_PADS = [
  { key: 'violet', color: '#8B5CF6' },
  { key: 'cyan', color: '#22D3EE' },
  { key: 'pink', color: '#F472B6' },
  { key: 'yellow', color: '#FACC15' },
] as const;

export interface PatternMemoryResult {
  playerId: string;
  nickname: string;
  color: string;
  /** Steps entered correctly. */
  progress: number;
  completed: boolean;
  timeMs: number | null;
  points: number;
}

export interface PatternMemoryHostView {
  game: 'pattern-memory';
  phase: PatternMemoryPhase;
  round: number;
  totalRounds: number;
  length: number;
  /** The sequence is public while it is shown (everyone watches it) and after the round. */
  sequence: number[] | null;
  /** Server time when playback starts and the gap between steps. */
  showStartsAt: number | null;
  stepMs: number;
  deadline: number | null;
  progress: { playerId: string; progress: number; completed: boolean; failed: boolean }[];
  results: PatternMemoryResult[] | null;
  leaderboard: LeaderboardEntry[];
  serverNow: number;
}

export interface PatternMemoryPlayerView {
  game: 'pattern-memory';
  phase: PatternMemoryPhase;
  round: number;
  totalRounds: number;
  length: number;
  sequence: number[] | null;
  showStartsAt: number | null;
  stepMs: number;
  deadline: number | null;
  progress: number;
  status: 'playing' | 'completed' | 'failed';
  result: { progress: number; completed: boolean; points: number } | null;
  score: number;
  rank: number | null;
  serverNow: number;
}
