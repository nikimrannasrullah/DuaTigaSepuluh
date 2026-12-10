import type { GameEventMessage } from '@dts/shared';

export type GameEventHandler = (msg: GameEventMessage) => void;

/** Tiny pub/sub so game components can subscribe to ephemeral game events (e.g. drawing ops). */
export class EventHub {
  private handlers = new Set<GameEventHandler>();
  on = (fn: GameEventHandler) => {
    this.handlers.add(fn);
    return () => {
      this.handlers.delete(fn);
    };
  };
  emit(msg: GameEventMessage) {
    for (const h of this.handlers) h(msg);
  }
}
