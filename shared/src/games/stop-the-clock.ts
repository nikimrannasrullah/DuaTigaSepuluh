import type { LeaderboardEntry } from '../room';

/** Stop the Clock: a stopwatch starts, disappears, and players stop it as close to a target as they can. */
export type StopClockPhase = 'ready' | 'running' | 'results';

export interface StopClockResult {
  playerId: string;
  nickname: string;
  color: string;
  /** Stopped time in ms, or null if the player never pressed STOP. */
  stoppedMs: number | null;
  /** Distance from the target in ms (null if no stop). */
  offMs: number | null;
  place: number | null;
  points: number;
}

export interface StopClockHostView {
  game: 'stop-the-clock';
  phase: StopClockPhase;
  round: number;
  totalRounds: number;
  targetMs: number;
  /** How long the running clock stays visible. */
  visibleMs: number;
  /** ready: when the clock starts. running: when the round closes. */
  deadline: number | null;
  /** Server time the clock started (running phase). */
  startedAt: number | null;
  stoppedIds: string[];
  results: StopClockResult[] | null;
  /** Running totals, shown next to each reveal. */
  leaderboard: LeaderboardEntry[];
  serverNow: number;
}

export interface StopClockPlayerView {
  game: 'stop-the-clock';
  phase: StopClockPhase;
  round: number;
  totalRounds: number;
  targetMs: number;
  visibleMs: number;
  deadline: number | null;
  startedAt: number | null;
  stopped: boolean;
  result: { stoppedMs: number | null; offMs: number | null; place: number | null; points: number } | null;
  score: number;
  rank: number | null;
  serverNow: number;
}
