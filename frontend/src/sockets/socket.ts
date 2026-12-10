import { io, type Socket } from 'socket.io-client';
import type { ClientToServerEvents, ServerToClientEvents } from '@dts/shared';

export type GameSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

/** One Socket.IO connection to the same origin that served the page (works on LAN, localhost and behind Cloudflare). */
export function createSocket(): GameSocket {
  const socket: GameSocket = io({
    path: '/socket.io',
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionDelay: 500,
    reconnectionDelayMax: 4000,
    timeout: 8000,
  });
  // Answer server latency probes immediately (used for fair reaction timing).
  socket.on('net:ping', (t, ack) => ack(t));
  return socket;
}

export type AckResult<T = object> = ({ ok: true } & T) | { ok: false; error: string };

/** Emit with an acknowledgement, resolving to the server's reply (or a timeout error). */
export function emitAck<T = object>(socket: GameSocket, event: keyof ClientToServerEvents, payload: unknown, timeoutMs = 6000): Promise<AckResult<T>> {
  return new Promise((resolve) => {
    (socket.timeout(timeoutMs) as any).emit(event, payload, (err: Error | null, res: AckResult<T>) => {
      if (err) resolve({ ok: false, error: 'Connection problem. Please try again.' });
      else resolve(res ?? { ok: false, error: 'No response.' });
    });
  });
}
