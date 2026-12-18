import type { GameMeta, GameSettings } from '@dts/shared';
import type { Scoreboard } from '../scoring/scoreboard.js';
import type { ContentService } from '../services/content.js';

export interface GamePlayer {
  id: string;
  nickname: string;
  color: string;
  connected: boolean;
}

export type TimerHandle = number;

/**
 * Everything a game module may use from the platform. Games never touch sockets, rooms or the database directly,
 * which keeps them independent, testable and isolated to their own room.
 */
export interface GameContext {
  readonly roomCode: string;
  readonly settings: GameSettings;
  readonly scores: Scoreboard;
  readonly content: ContentService;
  /** All players currently in the room, including temporarily disconnected ones. */
  players(): GamePlayer[];
  connectedPlayers(): GamePlayer[];
  player(id: string): GamePlayer | undefined;
  /** True if this player is the room leader (runs the room from their phone). */
  isLeader(playerId: string): boolean;
  /**
   * Content ids already used in this room, per bucket (e.g. 'bomb-pass'). The set lives as long as the room,
   * so later games in the same room can avoid repeating words and questions. See pickFresh().
   */
  seen(bucket: string): Set<string>;
  /** Smoothed round-trip time to a player's phone in ms (null if not yet measured). */
  latency(playerId: string): number | null;
  /** Authoritative server clock (epoch ms). */
  now(): number;
  /** Uniform [0, 1). Injectable for deterministic tests. */
  random(): number;
  /** Timers are owned by the room and cleared automatically when the game is disposed. */
  setTimer(ms: number, fn: () => void): TimerHandle;
  clearTimer(handle: TimerHandle | null | undefined): void;
  /** Push fresh host and player views. Calls in the same tick are batched. */
  sync(): void;
  /** Ephemeral event to the host screen only. */
  emitHost(type: string, payload: unknown): void;
  /** Ephemeral event to one player. */
  emitPlayer(playerId: string, type: string, payload: unknown): void;
  /** End the game. The platform builds the final leaderboard from `scores`. */
  finish(highlights?: string[]): void;
}

export interface GameInstance {
  /** Called once the start countdown has finished. May load content asynchronously. */
  start(): void | Promise<void>;
  /** Validated, rate-limited input from a player in this room. Must ignore anything invalid. */
  handleInput(playerId: string, type: string, payload: unknown): void;
  /** Optional host-only actions (e.g. skip). */
  handleHostAction?(type: string, payload: unknown): void;
  onPlayerJoined?(playerId: string): void;
  /** Player was removed from the room (kicked or left). */
  onPlayerRemoved?(playerId: string): void;
  onPlayerConnectionChanged?(playerId: string, connected: boolean): void;
  /** State for the shared screen. Must never contain secrets that the host screen should not show. */
  hostView(): unknown;
  /** Private state for one player. Must never contain other players' secrets or unrevealed answers. */
  playerView(playerId: string): unknown;
  dispose(): void;
}

export interface GameModule {
  meta: GameMeta;
  /** Per-player limit on game:input events per second, enforced by the platform before handleInput. */
  inputRateLimit?: { perSecond: number; burst: number };
  /** Optional extra check before a game starts (beyond minPlayers). Returns an error message, or null if it can start. */
  canStart?(settings: GameSettings, connectedPlayers: number): string | null;
  create(ctx: GameContext): GameInstance;
}
