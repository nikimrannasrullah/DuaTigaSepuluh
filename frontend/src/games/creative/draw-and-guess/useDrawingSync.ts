import { useEffect, useMemo, useRef } from 'react';
import type { DrawFullEvent, DrawOpsEvent } from '@dts/shared';
import type { GameEventHandler } from '../../../sockets/events';
import { DrawingSurface } from './surface';

/**
 * Keeps a local DrawingSurface in sync with the server: applies streamed ops, and requests a full copy whenever the
 * server's version is ahead of ours (e.g. after a reconnect or joining mid-drawing).
 */
export function useDrawingSync(opts: { turn: number; serverVersion: number; onEvent: (fn: GameEventHandler) => () => void; requestFull: () => void; enabled: boolean }) {
  const surface = useMemo(() => new DrawingSurface(), []);
  const turnRef = useRef(opts.turn);
  const requested = useRef<number>(-1);

  useEffect(() => {
    if (turnRef.current !== opts.turn) {
      turnRef.current = opts.turn;
      surface.reset();
      requested.current = -1;
    }
  }, [opts.turn, surface]);

  useEffect(
    () =>
      opts.onEvent((msg) => {
        if (msg.type === 'draw:ops') {
          const ev = msg.payload as DrawOpsEvent;
          surface.apply(ev.ops, ev.version);
        } else if (msg.type === 'draw:full') {
          const ev = msg.payload as DrawFullEvent;
          surface.setAll(ev.strokes, ev.version);
        }
      }),
    [opts.onEvent, surface],
  );

  useEffect(() => {
    if (!opts.enabled) return;
    if (opts.serverVersion > surface.version && requested.current !== opts.serverVersion) {
      requested.current = opts.serverVersion;
      opts.requestFull();
    }
  });

  useEffect(() => {
    const onResize = () => surface.resize();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [surface]);

  return surface;
}
