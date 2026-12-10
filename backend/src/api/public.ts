import { Router } from 'express';
import type { RuntimeConfig } from '@dts/shared';
import { config } from '../config.js';
import { audioManifest } from '../audio/manifest.js';
import { lanAddresses } from '../services/network.js';
import { publicCatalog } from '../services/gameStatus.js';
import type { RoomManager } from '../rooms/roomManager.js';

export function publicRouter(rooms: RoomManager): Router {
  const r = Router();

  r.get('/health', (_req, res) => {
    res.json({ ok: true, rooms: rooms.count(), uptime: Math.round(process.uptime()) });
  });

  r.get('/config', (_req, res) => {
    const body: RuntimeConfig = {
      publicUrl: config.publicUrl,
      lanAddresses: config.lanHost ? [config.lanHost] : lanAddresses(),
      port: config.port,
      maxPlayersPerRoom: config.maxPlayersPerRoom,
      version: config.version,
    };
    res.json(body);
  });

  r.get('/catalog', (_req, res) => {
    res.json({ games: publicCatalog() });
  });

  r.get('/audio/manifest', (_req, res) => {
    res.json({ tracks: audioManifest() });
  });

  /** Lets the join page check a code before asking for a nickname. */
  r.get('/rooms/:code', (req, res) => {
    const room = rooms.get(req.params.code);
    if (!room) {
      res.status(404).json({ error: 'Room not found.' });
      return;
    }
    res.json({ code: room.code, players: room.playerCount(), maxPlayers: config.maxPlayersPerRoom, full: room.playerCount() >= config.maxPlayersPerRoom });
  });

  return r;
}
