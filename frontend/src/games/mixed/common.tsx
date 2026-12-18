import { useMemo } from 'react';
import { getGameMeta, singleRoundSettings, type GameId, type RoomSnapshot } from '@dts/shared';

/**
 * The inner game was built to run on its own, so it is given the room as if it were the selected game
 * (with its single-round settings) and the mix's round counter in place of its own "1 of 1".
 */
export function useInnerRoom(room: RoomSnapshot, gameId: GameId): RoomSnapshot {
  return useMemo(() => {
    const meta = getGameMeta(gameId);
    return meta ? { ...room, selectedGame: { gameId, settings: singleRoundSettings(meta) } } : room;
  }, [room, gameId]);
}

type Counted = { round?: unknown; totalRounds?: unknown; turn?: unknown; totalTurns?: unknown };

/** Show the mix's round number. Only display fields are changed; `original` keeps the inner game's own value. */
export function withMixRound<V>(inner: V, round: number, total: number): { view: V; original: number | null } {
  const v = { ...(inner as Counted) };
  let original: number | null = null;
  if (typeof v.round === 'number') {
    original = v.round;
    v.round = round;
    v.totalRounds = total;
  }
  if (typeof v.turn === 'number') {
    original ??= v.turn;
    v.turn = round;
    v.totalTurns = total;
  }
  return { view: v as V, original };
}

/** Inputs carry the round they answer; turn the mix's round number back into the inner game's own. */
export function mapRoundBack(payload: unknown, mixRound: number, original: number | null): unknown {
  if (original === null || !payload || typeof payload !== 'object') return payload;
  const p = { ...(payload as Record<string, unknown>) };
  if (p.round === mixRound) p.round = original;
  if (p.turn === mixRound) p.turn = original;
  return p;
}
