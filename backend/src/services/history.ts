import type { GameId, GameResults, GameSettings } from '@dts/shared';
import { prisma } from '../database/client.js';
import { newId } from '../players/player.js';

/** Persist a finished game for statistics. Failures are logged and never affect gameplay. */
export async function recordGame(info: { roomCode: string; gameId: GameId; settings: GameSettings; results: GameResults; startedAt: number }) {
  try {
    await prisma.gameSession.create({
      data: {
        id: newId(),
        gameId: info.gameId,
        roomCode: info.roomCode,
        settings: JSON.stringify(info.settings),
        playerCount: info.results.leaderboard.length,
        startedAt: new Date(info.startedAt),
        players: {
          create: info.results.leaderboard.map((e) => ({ nickname: e.nickname, score: e.score, rank: e.rank })),
        },
      },
    });
  } catch (err) {
    console.error('[history] could not record game', err);
  }
}
