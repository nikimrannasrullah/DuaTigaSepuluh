import type { GameId, GameSettings } from './catalog';
import type { RoomSnapshot } from './room';

export type Ack<T = object> = (res: ({ ok: true } & T) | { ok: false; error: string }) => void;

export interface GameEventMessage {
  type: string;
  payload: unknown;
}

/** Events the server sends. Game data is always scoped to one room and, for private views, to one socket. */
export interface ServerToClientEvents {
  'room:state': (room: RoomSnapshot) => void;
  /** Host-only game view. */
  'game:host': (view: unknown) => void;
  /** Private per-player game view. */
  'game:player': (view: unknown) => void;
  /** Ephemeral game events (e.g. drawing operations, sound cues). */
  'game:event': (msg: GameEventMessage) => void;
  'room:kicked': () => void;
  'room:ended': (info: { reason: string }) => void;
  'net:ping': (t: number, ack: (t: number) => void) => void;
}

export interface ClientToServerEvents {
  'host:create': (payload: Record<string, never>, ack: Ack<{ roomCode: string; hostToken: string }>) => void;
  'host:resume': (payload: { roomCode: string; hostToken: string }, ack: Ack<{ roomCode: string }>) => void;
  'host:selectGame': (payload: { gameId: GameId | null; settings?: GameSettings }, ack: Ack) => void;
  'host:startGame': (payload: Record<string, never>, ack: Ack) => void;
  'host:skipIntro': (payload: Record<string, never>, ack: Ack) => void;
  'host:kick': (payload: { playerId: string }, ack: Ack) => void;
  'host:backToSelection': (payload: Record<string, never>, ack: Ack) => void;
  'host:restartGame': (payload: Record<string, never>, ack: Ack) => void;
  'host:endRoom': (payload: Record<string, never>, ack: Ack) => void;
  'host:gameAction': (payload: { type: string; payload?: unknown }, ack: Ack) => void;

  'player:join': (
    payload: { roomCode: string; nickname: string },
    ack: Ack<{ roomCode: string; playerId: string; sessionToken: string }>,
  ) => void;
  'player:resume': (
    payload: { roomCode: string; sessionToken: string },
    ack: Ack<{ roomCode: string; playerId: string; nickname: string }>,
  ) => void;
  'player:leave': (payload: Record<string, never>, ack: Ack) => void;
  'game:input': (payload: { type: string; payload?: unknown }, ack?: Ack) => void;
}
