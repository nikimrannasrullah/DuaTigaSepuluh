import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { config } from './config.js';
import { publicRouter } from './api/public.js';
import { adminRouter } from './api/admin.js';
import { audioDir } from './audio/manifest.js';
import { httpRateLimit } from './middleware/httpRateLimit.js';
import { isOriginAllowed } from './multiplayer/origins.js';
import type { RoomManager } from './rooms/roomManager.js';

export function createApp(rooms: RoomManager) {
  const app = express();
  app.set('trust proxy', config.trustProxy === 'true' ? true : /^\d+$/.test(config.trustProxy) ? Number(config.trustProxy) : config.trustProxy);
  app.disable('x-powered-by');

  app.use(
    helmet({
      contentSecurityPolicy: {
        useDefaults: true,
        directives: {
          'default-src': ["'self'"],
          'script-src': ["'self'"],
          'style-src': ["'self'", "'unsafe-inline'"],
          'img-src': ["'self'", 'data:', 'blob:'],
          'media-src': ["'self'", 'blob:', 'data:'],
          'connect-src': ["'self'", 'ws:', 'wss:'],
          'font-src': ["'self'", 'data:'],
          // Allow plain-HTTP LAN use: do not force HTTPS upgrades for local play.
          'upgrade-insecure-requests': null,
        },
      },
      crossOriginEmbedderPolicy: false,
      strictTransportSecurity: config.publicUrl?.startsWith('https://') ? undefined : false,
    }),
  );

  // CORS for the API: only allowed origins may call it cross-origin.
  app.use('/api', (req: Request, res: Response, next: NextFunction) => {
    const origin = req.headers.origin;
    if (origin && !isOriginAllowed(origin, req.headers.host)) {
      res.status(403).json({ error: 'Origin not allowed.' });
      return;
    }
    if (origin) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE');
    }
    if (req.method === 'OPTIONS') {
      res.sendStatus(204);
      return;
    }
    next();
  });

  app.use(express.json({ limit: '2mb' }));
  app.use(cookieParser());
  app.use('/api', httpRateLimit(600, 60_000));
  app.use('/api/rooms', httpRateLimit(60, 60_000));
  app.use('/api', publicRouter(rooms));
  app.use('/api/admin', adminRouter(rooms));
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Not found.' });
  });

  // Optional locally hosted audio files.
  app.use('/audio', express.static(audioDir(), { maxAge: '7d', fallthrough: false }));

  // Built frontend (production). In development Vite serves the frontend and proxies /api and /socket.io here.
  const dist = config.frontendDist;
  if (fs.existsSync(path.join(dist, 'index.html'))) {
    app.use(express.static(dist, { index: false, maxAge: '1h', setHeaders: (res, file) => {
      if (/\/assets\//.test(file)) res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    } }));
    app.get(/^(?!\/(api|socket\.io|audio)\/).*/, (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.join(dist, 'index.html'));
    });
  } else {
    app.get('/', (_req, res) => {
      res.type('text').send('DuaTigaSepuluh API is running. Start the frontend with `npm run dev` or build it with `npm run build`.');
    });
  }

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const status = (err as { status?: number })?.status;
    if (status && status >= 400 && status < 500) {
      res.status(status).json({ error: 'Bad request.' });
      return;
    }
    console.error('[http] unhandled error', err);
    res.status(500).json({ error: 'Something went wrong.' });
  });

  return app;
}
