import type { GameId, GameSettings } from './catalog';

/** Shared room lifecycle states (spec §14). Individual games have their own internal phases. */
export type RoomStatus =
  | 'WAITING_FOR_PLAYERS'
  | 'GAME_SELECTION'
  | 'GAME_READY'
  | 'GAME_STARTING'
  | 'IN_GAME'
  | 'GAME_FINISHED';

/** Internal game phases that game modules map onto (spec §14 suggested states). */
export type GamePhase = 'ROUND_ACTIVE' | 'ROUND_LOCKED' | 'ROUND_RESULTS' | 'LEADERBOARD' | 'GAME_FINISHED' | 'INTERMISSION';

export interface PlayerPublic {
  id: string;
  nickname: string;
  color: string;
  connected: boolean;
  /** Cumulative score in the current game (0 outside a game). */
  score: number;
}

export interface LeaderboardEntry {
  playerId: string;
  nickname: string;
  color: string;
  score: number;
  rank: number;
  /** Rank in the previous leaderboard, for movement animations. */
  previousRank?: number;
  /** Points gained in the latest round. */
  delta?: number;
}

export interface GameResults {
  gameId: GameId;
  leaderboard: LeaderboardEntry[];
  winners: string[];
  /** Optional game-specific summary lines, e.g. "Fastest reaction: Aina (182 ms)". */
  highlights: string[];
}

export interface RoomSnapshot {
  id: string;
  code: string;
  status: RoomStatus;
  hostConnected: boolean;
  maxPlayers: number;
  players: PlayerPublic[];
  /** The player who can run the room from their phone (first to join, while connected). */
  leaderId: string | null;
  selectedGame: { gameId: GameId; settings: GameSettings } | null;
  /** Server epoch ms at which the intro (GAME_READY) auto-advances. */
  introEndsAt: number | null;
  /** Server epoch ms at which the GAME_STARTING countdown finishes. */
  countdownEndsAt: number | null;
  results: GameResults | null;
  serverNow: number;
}

export interface RuntimeConfig {
  publicUrl: string | null;
  lanAddresses: string[];
  port: number;
  maxPlayersPerRoom: number;
  version: string;
}
