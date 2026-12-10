import type { ComponentType } from 'react';
import type { GameId, PlayerPublic, RoomSnapshot } from '@dts/shared';
import type { GameEventHandler } from '../sockets/events';
import type { AckResult } from '../sockets/socket';

export interface HostGameProps<V = any> {
  view: V;
  room: RoomSnapshot;
  offset: number;
  action: (type: string, payload?: unknown) => Promise<AckResult>;
  onEvent: (fn: GameEventHandler) => () => void;
}

export interface ControllerProps<V = any> {
  view: V;
  room: RoomSnapshot;
  me: PlayerPublic;
  offset: number;
  send: (type: string, payload?: unknown) => Promise<AckResult>;
  sendFast: (type: string, payload?: unknown) => void;
  onEvent: (fn: GameEventHandler) => () => void;
}

export interface GameUI {
  Host: ComponentType<HostGameProps>;
  Controller: ComponentType<ControllerProps>;
}

export type GameUIRegistry = Partial<Record<GameId, GameUI>>;
