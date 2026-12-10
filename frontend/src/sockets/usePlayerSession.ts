import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { GameId, GameSettings, RoomSnapshot } from '@dts/shared';
import { normalizeRoomCode } from '@dts/shared';
import { createSocket, emitAck, type AckResult, type GameSocket } from './socket';
import { EventHub } from './events';
import { KEYS, loadRaw, remove, save } from '../services/storage';

export type PlayerStatus = 'connecting' | 'join' | 'joined' | 'kicked' | 'ended';

export function usePlayerSession(initialCode: string) {
  const socketRef = useRef<GameSocket | null>(null);
  const hub = useMemo(() => new EventHub(), []);
  const [code, setCode] = useState(normalizeRoomCode(initialCode));
  const codeRef = useRef(code);
  codeRef.current = code;
  const [status, setStatus] = useState<PlayerStatus>('connecting');
  const statusRef = useRef(status);
  statusRef.current = status;
  const [room, setRoom] = useState<RoomSnapshot | null>(null);
  const [view, setView] = useState<unknown>(null);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [connected, setConnected] = useState(true);
  const [endReason, setEndReason] = useState<string | null>(null);

  useEffect(() => {
    const socket = createSocket();
    socketRef.current = socket;

    socket.on('connect', async () => {
      setConnected(true);
      const c = codeRef.current;
      const token = c ? loadRaw<string>(KEYS.player(c)) : null;
      if (c && token) {
        const res = await emitAck<{ playerId: string }>(socket, 'player:resume', { roomCode: c, sessionToken: token });
        if (res.ok) {
          setPlayerId(res.playerId);
          setStatus('joined');
          return;
        }
        remove(KEYS.player(c));
      }
      if (statusRef.current === 'joined') {
        setEndReason('This room is no longer available.');
        setStatus('ended');
        return;
      }
      setStatus('join');
    });
    socket.on('disconnect', () => setConnected(false));
    socket.on('room:state', setRoom);
    socket.on('game:player', setView);
    socket.on('game:event', (msg) => hub.emit(msg));
    socket.on('room:kicked', () => {
      remove(KEYS.player(codeRef.current));
      setStatus('kicked');
    });
    socket.on('room:ended', ({ reason }) => {
      remove(KEYS.player(codeRef.current));
      setEndReason(reason);
      setStatus('ended');
    });
    return () => {
      socket.removeAllListeners();
      socket.disconnect();
    };
  }, [hub]);

  const join = useCallback(async (roomCode: string, nickname: string): Promise<AckResult> => {
    const socket = socketRef.current;
    if (!socket) return { ok: false, error: 'Not connected.' };
    const c = normalizeRoomCode(roomCode);
    const res = await emitAck<{ playerId: string; sessionToken: string }>(socket, 'player:join', { roomCode: c, nickname });
    if (res.ok) {
      save(KEYS.player(c), res.sessionToken);
      save(KEYS.lastNickname, nickname);
      setCode(c);
      setPlayerId(res.playerId);
      setStatus('joined');
    }
    return res;
  }, []);

  const send = useCallback(async (type: string, payload?: unknown) => {
    const socket = socketRef.current;
    if (!socket) return { ok: false as const, error: 'Not connected.' };
    return emitAck(socket, 'game:input', { type, payload });
  }, []);

  /** Fire-and-forget input for high-frequency events (drawing). */
  const sendFast = useCallback((type: string, payload?: unknown) => {
    socketRef.current?.emit('game:input', { type, payload });
  }, []);

  const leave = useCallback(async () => {
    const socket = socketRef.current;
    if (socket) await emitAck(socket, 'player:leave', {});
    remove(KEYS.player(codeRef.current));
    setStatus('join');
    setRoom(null);
    setView(null);
  }, []);

  /** Room controls for the leader (first player to join). The server checks leadership on every call. */
  const leader = useMemo(() => {
    const call = (event: Parameters<typeof emitAck>[1], payload: unknown = {}): Promise<AckResult> => {
      const socket = socketRef.current;
      return socket ? emitAck(socket, event, payload) : Promise.resolve({ ok: false, error: 'Not connected.' });
    };
    return {
      selectGame: (gameId: GameId | null, settings?: GameSettings) => call('host:selectGame', { gameId, settings }),
      startGame: () => call('host:startGame'),
      skipIntro: () => call('host:skipIntro'),
      kick: (id: string) => call('host:kick', { playerId: id }),
      restartGame: () => call('host:restartGame'),
      backToSelection: () => call('host:backToSelection'),
      gameAction: (type: string) => call('host:gameAction', { type }),
    };
  }, []);

  const me = room?.players.find((p) => p.id === playerId) ?? null;
  const isLeader = !!room && !!playerId && room.leaderId === playerId;
  return { code, status, room, view, me, playerId, connected, endReason, join, send, sendFast, leave, onEvent: hub.on, setStatus, isLeader, leader };
}
