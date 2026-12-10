import type { Server as HttpServer } from 'node:http';
import { Server, type Socket } from 'socket.io';
import { z } from 'zod';
import type { ClientToServerEvents, ServerToClientEvents } from '@dts/shared';
import { config } from '../config.js';
import { KeyedWindowLimiter, TokenBucket } from '../middleware/tokenBucket.js';
import type { RoomManager } from '../rooms/roomManager.js';
import type { Room } from '../rooms/room.js';
import { isOriginAllowed } from './origins.js';

interface SocketData {
  role: 'host' | 'player' | null;
  roomCode: string | null;
  playerId: string | null;
  ip: string;
  bucket: TokenBucket;
  inputBucket: TokenBucket | null;
  inputBucketGame: string | null;
}

type IOServer = Server<ClientToServerEvents, ServerToClientEvents, Record<string, never>, SocketData>;
type IOSocket = Socket<ClientToServerEvents, ServerToClientEvents, Record<string, never>, SocketData>;

export const channel = (code: string) => `room:${code}`;

const roomCodeSchema = z.string().min(1).max(12);
const tokenSchema = z.string().min(16).max(128);
const schemas = {
  resume: z.object({ roomCode: roomCodeSchema, hostToken: tokenSchema }),
  select: z.object({ gameId: z.string().max(40).nullable(), settings: z.record(z.unknown()).optional() }),
  kick: z.object({ playerId: z.string().uuid() }),
  action: z.object({ type: z.string().min(1).max(40), payload: z.unknown().optional() }),
  join: z.object({ roomCode: roomCodeSchema, nickname: z.string().max(64) }),
  playerResume: z.object({ roomCode: roomCodeSchema, sessionToken: tokenSchema }),
  input: z.object({ type: z.string().min(1).max(40), payload: z.unknown().optional() }),
};

type AckFn = (res: { ok: boolean; error?: string; [k: string]: unknown }) => void;
const safeAck = (ack: unknown): AckFn => (typeof ack === 'function' ? (ack as AckFn) : () => {});

export function createSocketServer(httpServer: HttpServer, rooms: RoomManager): IOServer {
  const io: IOServer = new Server(httpServer, {
    cors: { origin: (origin, cb) => cb(null, isOriginAllowed(origin)), credentials: false },
    allowRequest: (req, cb) => cb(null, isOriginAllowed(req.headers.origin, req.headers.host)),
    maxHttpBufferSize: 64 * 1024,
    pingInterval: 10000,
    pingTimeout: 8000,
    connectionStateRecovery: undefined,
  });

  const createLimiter = new KeyedWindowLimiter(10, 60_000);
  const joinLimiter = new KeyedWindowLimiter(90, 60_000);

  io.on('connection', (socket: IOSocket) => {
    const forwarded = socket.handshake.headers['cf-connecting-ip'] ?? socket.handshake.headers['x-forwarded-for'];
    socket.data.ip = (Array.isArray(forwarded) ? forwarded[0] : forwarded)?.split(',')[0].trim() || socket.handshake.address;
    socket.data.role = null;
    socket.data.roomCode = null;
    socket.data.playerId = null;
    socket.data.bucket = new TokenBucket(25, 60);
    socket.data.inputBucket = null;
    socket.data.inputBucketGame = null;

    let pingTimer: ReturnType<typeof setInterval> | null = null;

    /** Wrap a handler with the global per-socket rate limit, payload validation and error safety. */
    function on<E extends keyof ClientToServerEvents>(event: E, schema: z.ZodTypeAny | null, fn: (data: any, ack: AckFn) => void) {
      socket.on(event, ((data: unknown, ack: unknown) => {
        const reply = safeAck(ack);
        if (!socket.data.bucket.take()) return reply({ ok: false, error: 'rate_limited' });
        let parsed: unknown = data;
        if (schema) {
          const r = schema.safeParse(data ?? {});
          if (!r.success) return reply({ ok: false, error: 'Invalid request.' });
          parsed = r.data;
        }
        try {
          fn(parsed, reply);
        } catch (err) {
          console.error(`[socket] ${String(event)} failed`, err);
          reply({ ok: false, error: 'Server error.' });
        }
      }) as any);
    }

    const hostRoom = (): Room | null => {
      if (socket.data.role !== 'host' || !socket.data.roomCode) return null;
      const room = rooms.get(socket.data.roomCode);
      return room && room.hostSocketId === socket.id ? room : null;
    };

    const playerRoom = (): { room: Room; playerId: string } | null => {
      if (socket.data.role !== 'player' || !socket.data.roomCode || !socket.data.playerId) return null;
      const room = rooms.get(socket.data.roomCode);
      if (!room) return null;
      const p = room.getPlayer(socket.data.playerId);
      return p && p.socketId === socket.id ? { room, playerId: p.id } : null;
    };

    /** The host screen, or the room leader's phone, may run the room (choose, start, skip, play again). */
    const controlRoom = (): Room | null => {
      const host = hostRoom();
      if (host) return host;
      const pr = playerRoom();
      return pr && pr.room.isLeader(pr.playerId) ? pr.room : null;
    };

    const leaveCurrent = () => {
      if (socket.data.roomCode) socket.leave(channel(socket.data.roomCode));
      socket.data.role = null;
      socket.data.roomCode = null;
      socket.data.playerId = null;
    };

    const bindHost = (room: Room) => {
      leaveCurrent();
      if (room.hostSocketId && room.hostSocketId !== socket.id) {
        // Another tab took over as host: detach the old one.
        const old = io.sockets.sockets.get(room.hostSocketId);
        old?.leave(channel(room.code));
        if (old) old.data.role = null;
      }
      socket.data.role = 'host';
      socket.data.roomCode = room.code;
      socket.join(channel(room.code));
      room.attachHost(socket.id);
    };

    const bindPlayer = (room: Room, playerId: string) => {
      leaveCurrent();
      socket.data.role = 'player';
      socket.data.roomCode = room.code;
      socket.data.playerId = playerId;
      socket.join(channel(room.code));
      if (!pingTimer) {
        pingTimer = setInterval(() => measureRtt(), 5000);
        setTimeout(measureRtt, 500);
      }
    };

    const measureRtt = () => {
      const pr = playerRoom();
      if (!pr) return;
      const sent = Date.now();
      socket.timeout(4000).emit('net:ping', sent, (err: Error | null) => {
        if (!err) pr.room.recordRtt(pr.playerId, Date.now() - sent);
      });
    };

    // ------------------------------------------------------------ host events

    on('host:create', null, (_d, ack) => {
      if (!createLimiter.hit(socket.data.ip)) return ack({ ok: false, error: 'Too many rooms created. Please wait a minute.' });
      const room = rooms.create();
      if (!room) return ack({ ok: false, error: 'The server is busy. Please try again later.' });
      bindHost(room);
      ack({ ok: true, roomCode: room.code, hostToken: room.hostToken });
    });

    on('host:resume', schemas.resume, (d, ack) => {
      const room = rooms.get(d.roomCode);
      if (!room || !room.isHostToken(d.hostToken)) return ack({ ok: false, error: 'Room not found or has ended.' });
      bindHost(room);
      ack({ ok: true, roomCode: room.code });
    });

    on('host:selectGame', schemas.select, (d, ack) => {
      const room = controlRoom();
      if (!room) return ack({ ok: false, error: 'Not the host.' });
      ack(room.selectGame(d.gameId, d.settings));
    });

    on('host:startGame', null, (_d, ack) => {
      const room = controlRoom();
      if (!room) return ack({ ok: false, error: 'Not the host.' });
      ack(room.startGame());
    });

    on('host:skipIntro', null, (_d, ack) => {
      const room = controlRoom();
      if (!room) return ack({ ok: false, error: 'Not the host.' });
      ack(room.skipIntro());
    });

    on('host:kick', schemas.kick, (d, ack) => {
      const room = controlRoom();
      if (!room) return ack({ ok: false, error: 'Not the host.' });
      if (socket.data.role === 'player' && d.playerId === socket.data.playerId) return ack({ ok: false, error: 'Use Leave room instead.' });
      ack(room.removePlayer(d.playerId, 'kicked') ? { ok: true } : { ok: false, error: 'Player not found.' });
    });

    on('host:backToSelection', null, (_d, ack) => {
      const room = controlRoom();
      if (!room) return ack({ ok: false, error: 'Not the host.' });
      room.backToSelection();
      ack({ ok: true });
    });

    on('host:restartGame', null, (_d, ack) => {
      const room = controlRoom();
      if (!room) return ack({ ok: false, error: 'Not the host.' });
      ack(room.restartGame());
    });

    on('host:endRoom', null, (_d, ack) => {
      const room = hostRoom();
      if (!room) return ack({ ok: false, error: 'Not the host.' });
      ack({ ok: true });
      room.close('The host ended the room.');
    });

    on('host:gameAction', schemas.action, (d, ack) => {
      const room = controlRoom();
      if (!room) return ack({ ok: false, error: 'Not the host.' });
      room.handleHostAction(d.type, d.payload);
      ack({ ok: true });
    });

    // ------------------------------------------------------------ player events

    on('player:join', schemas.join, (d, ack) => {
      if (!joinLimiter.hit(socket.data.ip)) return ack({ ok: false, error: 'Too many join attempts. Please wait a minute.' });
      const room = rooms.get(d.roomCode);
      if (!room) return ack({ ok: false, error: 'Room not found. Check the code and try again.' });
      // If this socket was already a player somewhere, leave that identity cleanly.
      const existing = playerRoom();
      if (existing && existing.room.code === room.code) {
        const p = room.getPlayer(existing.playerId)!;
        return ack({ ok: true, roomCode: room.code, playerId: p.id, sessionToken: p.sessionToken });
      }
      const res = room.join(d.nickname, socket.id);
      if (!res.ok) return ack(res);
      bindPlayer(room, res.player.id);
      ack({ ok: true, roomCode: room.code, playerId: res.player.id, sessionToken: res.player.sessionToken });
      room.broadcastRoom();
    });

    on('player:resume', schemas.playerResume, (d, ack) => {
      const room = rooms.get(d.roomCode);
      if (!room) return ack({ ok: false, error: 'Room not found or has ended.' });
      const player = room.findPlayerByToken(d.sessionToken);
      if (!player) return ack({ ok: false, error: 'Your session has expired. Please join again.' });
      bindPlayer(room, player.id);
      const previous = room.resume(player, socket.id);
      if (previous) {
        const old = io.sockets.sockets.get(previous);
        if (old) {
          old.leave(channel(room.code));
          old.data.role = null;
          old.data.playerId = null;
          old.emit('room:ended', { reason: 'You joined from another tab or device.' });
        }
      }
      ack({ ok: true, roomCode: room.code, playerId: player.id, nickname: player.nickname });
      room.broadcastRoom();
    });

    on('player:leave', null, (_d, ack) => {
      const pr = playerRoom();
      if (!pr) return ack({ ok: false, error: 'Not in a room.' });
      pr.room.removePlayer(pr.playerId, 'left');
      leaveCurrent();
      ack({ ok: true });
    });

    on('game:input', schemas.input, (d, ack) => {
      const pr = playerRoom();
      if (!pr) return ack({ ok: false, error: 'Not in a room.' });
      const module = pr.room.activeModule;
      if (!module) return ack({ ok: false, error: 'No game running.' });
      // Per-game input limiter (e.g. drawing allows more events than quiz answers).
      if (socket.data.inputBucketGame !== module.meta.id) {
        const lim = module.inputRateLimit ?? { perSecond: 5, burst: 10 };
        socket.data.inputBucket = new TokenBucket(lim.perSecond, lim.burst);
        socket.data.inputBucketGame = module.meta.id;
      }
      if (!socket.data.inputBucket!.take()) return ack({ ok: false, error: 'rate_limited' });
      pr.room.handleInput(pr.playerId, d.type, d.payload);
      ack({ ok: true });
    });

    socket.on('disconnect', () => {
      if (pingTimer) clearInterval(pingTimer);
      const code = socket.data.roomCode;
      if (!code) return;
      const room = rooms.get(code);
      if (!room) return;
      if (socket.data.role === 'host') room.hostDisconnected(socket.id);
      else if (socket.data.role === 'player') room.playerDisconnected(socket.id);
    });
  });

  return io;
}

/** Bridges rooms to Socket.IO, so room logic stays transport-agnostic. */
export function socketTransport(getIo: () => IOServer) {
  return {
    toRoom: (code: string, event: string, data: unknown) => getIo().to(channel(code)).emit(event as any, data as any),
    toSocket: (id: string, event: string, data: unknown) => getIo().to(id).emit(event as any, data as any),
    detachSocket: (id: string, code: string) => {
      const s = getIo().sockets.sockets.get(id);
      if (!s) return;
      s.leave(channel(code));
      if (s.data.roomCode === code) {
        s.data.role = null;
        s.data.roomCode = null;
        s.data.playerId = null;
      }
    },
  };
}

