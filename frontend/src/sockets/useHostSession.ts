import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { GameId, GameSettings, RoomSnapshot } from '@dts/shared';
import { createSocket, emitAck, type GameSocket } from './socket';
import { EventHub } from './events';
import { KEYS, loadRaw, remove, save } from '../services/storage';
import { getAudio } from '../audio/AudioManager';

export type HostStatus = 'connecting' | 'ready' | 'ended' | 'error';

interface StoredHost {
  roomCode: string;
  hostToken: string;
}

export function useHostSession() {
  const socketRef = useRef<GameSocket | null>(null);
  const hub = useMemo(() => new EventHub(), []);
  const [status, setStatus] = useState<HostStatus>('connecting');
  const [room, setRoom] = useState<RoomSnapshot | null>(null);
  const [view, setView] = useState<unknown>(null);
  const [connected, setConnected] = useState(true);
  const [endReason, setEndReason] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const prevPlayers = useRef<number>(-1);
  const statusRef = useRef(status);
  statusRef.current = status;

  useEffect(() => {
    const socket = createSocket();
    socketRef.current = socket;

    const createRoom = async () => {
      const res = await emitAck<{ roomCode: string; hostToken: string }>(socket, 'host:create', {});
      if (res.ok) {
        save(KEYS.host, { roomCode: res.roomCode, hostToken: res.hostToken } satisfies StoredHost);
        setStatus('ready');
        getAudio('host').sfx('roomCreated');
      } else {
        setError(res.error);
        setStatus('error');
      }
    };

    socket.on('connect', async () => {
      setConnected(true);
      const stored = loadRaw<StoredHost>(KEYS.host);
      if (stored?.roomCode && stored.hostToken) {
        const res = await emitAck(socket, 'host:resume', stored);
        if (res.ok) {
          setStatus('ready');
          return;
        }
        remove(KEYS.host);
      }
      // A disconnect while hosting must never silently create a second room.
      if (statusRef.current === 'ready') {
        setEndReason('This room is no longer available.');
        setStatus('ended');
        return;
      }
      await createRoom();
    });
    socket.on('disconnect', () => setConnected(false));
    socket.on('room:state', (r) => {
      if (prevPlayers.current >= 0 && r.players.length > prevPlayers.current && r.status !== 'IN_GAME') getAudio('host').sfx('join');
      prevPlayers.current = r.players.length;
      setRoom(r);
      if (r.status !== 'IN_GAME') setView(null);
    });
    socket.on('game:host', (v) => setView(v));
    socket.on('game:event', (msg) => hub.emit(msg));
    socket.on('room:ended', ({ reason }) => {
      remove(KEYS.host);
      setEndReason(reason);
      setStatus('ended');
    });
    return () => {
      socket.removeAllListeners();
      socket.disconnect();
    };
  }, [hub]);

  const call = useCallback(async (event: Parameters<typeof emitAck>[1], payload: unknown = {}) => {
    const socket = socketRef.current;
    if (!socket) return { ok: false as const, error: 'Not connected.' };
    const res = await emitAck(socket, event, payload);
    if (!res.ok && res.error !== 'rate_limited') setError(res.error);
    else setError(null);
    return res;
  }, []);

  const actions = useMemo(
    () => ({
      selectGame: (gameId: GameId | null, settings?: GameSettings) => call('host:selectGame', { gameId, settings }),
      startGame: () => call('host:startGame'),
      skipIntro: () => call('host:skipIntro'),
      kick: (playerId: string) => call('host:kick', { playerId }),
      backToSelection: () => call('host:backToSelection'),
      restartGame: () => call('host:restartGame'),
      endRoom: () => call('host:endRoom'),
      gameAction: (type: string, payload?: unknown) => call('host:gameAction', { type, payload }),
      newRoom: () => {
        remove(KEYS.host);
        window.location.reload();
      },
    }),
    [call],
  );

  return { status, room, view, connected, endReason, error, setError, actions, onEvent: hub.on };
}
