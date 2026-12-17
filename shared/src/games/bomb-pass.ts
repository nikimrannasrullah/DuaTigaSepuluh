import type { LeaderboardEntry } from '../room';

export type BombPassPhase = 'live' | 'boom';

export interface BombQuestion {
  id: string;
  text: string;
  choices: string[];
}

export interface BombHolder {
  playerId: string;
  nickname: string;
  color: string;
}

export interface BombBoom {
  loser: BombHolder | null;
  survivorPoints: number;
  survivors: number;
}

export interface BombPassHostView {
  game: 'bomb-pass';
  phase: BombPassPhase;
  round: number;
  totalRounds: number;
  holder: BombHolder | null;
  /** The holder's question, shown so the room can shout (or heckle). */
  question: BombQuestion | null;
  passes: number;
  /** When the bomb was lit (server clock). The fuse length itself stays secret. */
  litAt: number | null;
  boom: BombBoom | null;
  leaderboard: LeaderboardEntry[];
  serverNow: number;
}

export interface BombPassPlayerView {
  game: 'bomb-pass';
  phase: BombPassPhase;
  round: number;
  totalRounds: number;
  holding: boolean;
  holderName: string | null;
  question: BombQuestion | null;
  /** After a wrong answer the holder is locked out until this time. */
  lockedUntil: number | null;
  wrongs: number;
  litAt: number | null;
  boom: (BombBoom & { exploded: boolean; myPoints: number }) | null;
  score: number;
  rank: number | null;
  serverNow: number;
}

export const BOMB_CORRECT_POINTS = 100;
export const BOMB_SURVIVOR_POINTS = 300;
export const BOMB_WRONG_LOCK_MS = 1500;
