import type { GameId } from '../catalog';
import type { LeaderboardEntry } from '../room';

/** Mixed Mode: each round is one round of a randomly chosen game. The wrapper carries the inner game's view. */
export interface MixedNextGame {
  id: GameId;
  name: string;
  collection: 'knowledge' | 'creative' | 'arcade';
  tagline: string;
  instructions: string[];
  controls: string;
}

export interface MixedHostView {
  game: 'mixed';
  phase: 'intro' | 'play';
  round: number;
  totalRounds: number;
  next: MixedNextGame;
  introEndsAt: number | null;
  leaderboard: LeaderboardEntry[];
  /** The inner game's own host view while it plays. */
  inner: unknown;
  serverNow: number;
}

export interface MixedPlayerView {
  game: 'mixed';
  phase: 'intro' | 'play';
  round: number;
  totalRounds: number;
  next: MixedNextGame;
  introEndsAt: number | null;
  score: number;
  rank: number | null;
  inner: unknown;
  serverNow: number;
}
