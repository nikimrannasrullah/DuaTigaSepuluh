import http from 'node:http';
import { config } from './config.js';
import { createApp } from './app.js';
import { prisma } from './database/client.js';
import { buildRegistry } from './game-engine/registry.js';
import { createSocketServer, socketTransport } from './multiplayer/socketServer.js';
import { RoomManager } from './rooms/roomManager.js';
import { PrismaContentService } from './services/content.js';
import { isGameActive, refreshGameStatus } from './services/gameStatus.js';
import { recordGame } from './services/history.js';
import { lanAddresses } from './services/network.js';

async function main() {
  await prisma.$connect();
  await refreshGameStatus();

  let io: ReturnType<typeof createSocketServer> | null = null;
  const rooms = new RoomManager({
    transport: socketTransport(() => io!),
    content: new PrismaContentService(),
    games: buildRegistry(),
    isGameAvailable: isGameActive,
    maxPlayers: config.maxPlayersPerRoom,
    maxRooms: config.maxRooms,
    hostGraceMs: config.hostReconnectGracePeriod * 1000,
    idleTimeoutMs: config.roomIdleTimeout * 1000,
    cleanupIntervalMs: config.roomCleanupInterval * 1000,
    onGameFinished: ({ room, gameId, settings, results, startedAt }) => {
      void recordGame({ roomCode: room.code, gameId, settings, results, startedAt });
    },
    log: (msg, extra) => console.error(`[room] ${msg}`, extra ?? ''),
  });

  const server = http.createServer(createApp(rooms));
  io = createSocketServer(server, rooms);
  rooms.start();

  server.listen(config.port, config.host, () => {
    const lan = config.lanHost ? [config.lanHost] : lanAddresses();
    console.log('\n  DuaTigaSepuluh — Think. Create. Play Together.\n');
    console.log(`  Local:   http://localhost:${config.port}`);
    for (const ip of lan) console.log(`  LAN:     http://${ip}:${config.port}   (players: http://${ip}:${config.port}/play)`);
    if (config.publicUrl) console.log(`  Public:  ${config.publicUrl}`);
    console.log('');
  });

  const shutdown = async (signal: string) => {
    console.log(`\n${signal} received, shutting down...`);
    rooms.stop();
    io?.close();
    server.close();
    await prisma.$disconnect();
    process.exit(0);
  };
  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

main().catch((err) => {
  console.error('Failed to start DuaTigaSepuluh:', err);
  process.exit(1);
});
