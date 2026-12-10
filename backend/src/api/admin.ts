import { Router, type Request, type Response } from 'express';
import { z } from 'zod';
import { GAME_CATALOG, getGameMeta, sanitizeSettings } from '@dts/shared';
import { prisma } from '../database/client.js';
import { verifyPassword } from '../auth/password.js';
import { SESSION_COOKIE, createSessionToken, readSessionToken, requireAdmin, setSessionCookie } from '../auth/session.js';
import { httpRateLimit } from '../middleware/httpRateLimit.js';
import { refreshGameStatus } from '../services/gameStatus.js';
import type { RoomManager } from '../rooms/roomManager.js';
import { questionInput, wordInput, type QuestionInput } from './schemas.js';

const loginSchema = z.object({ username: z.string().min(1).max(60), password: z.string().min(1).max(200) });

function isSecure(req: Request): boolean {
  return req.secure || req.headers['x-forwarded-proto'] === 'https';
}

function bad(res: Response, error: unknown) {
  if (error instanceof z.ZodError) return res.status(400).json({ error: error.issues.map((i) => `${i.path.join('.') || 'value'}: ${i.message}`).join('; ') });
  return res.status(400).json({ error: String(error) });
}

async function categoryId(name: string): Promise<number> {
  const cat = await prisma.questionCategory.upsert({ where: { name }, update: {}, create: { name } });
  return cat.id;
}

async function questionData(q: QuestionInput) {
  return {
    categoryId: await categoryId(q.category),
    type: q.type,
    difficulty: q.difficulty,
    language: q.language,
    text: q.text,
    choices: q.type === 'multiple_choice' ? JSON.stringify(q.choices) : null,
    answer: JSON.stringify(q.answer),
    tolerance: q.tolerance ?? null,
    unit: q.unit ?? null,
    explanation: q.explanation ?? null,
    active: q.active,
  };
}

function serializeQuestion(q: { id: number; type: string; difficulty: string; language: string; text: string; choices: string | null; answer: string; tolerance: number | null; unit: string | null; explanation: string | null; active: boolean; category: { name: string } }) {
  return {
    id: q.id,
    category: q.category.name,
    type: q.type,
    difficulty: q.difficulty,
    language: q.language,
    text: q.text,
    choices: q.choices ? JSON.parse(q.choices) : undefined,
    answer: JSON.parse(q.answer),
    tolerance: q.tolerance,
    unit: q.unit,
    explanation: q.explanation,
    active: q.active,
  };
}

const idParam = (req: Request) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) throw new Error('Invalid id');
  return id;
};

export function adminRouter(rooms: RoomManager): Router {
  const r = Router();

  // ------------------------------------------------------------- auth
  r.post('/login', httpRateLimit(10, 15 * 60 * 1000, 'Too many login attempts. Try again in 15 minutes.'), async (req, res) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Username and password are required.' });
    const admin = await prisma.adminUser.findUnique({ where: { username: parsed.data.username } });
    // Always run a hash comparison so response time does not reveal whether the user exists.
    const ok = await verifyPassword(parsed.data.password, admin?.passwordHash ?? 'scrypt$16384$8$1$AAAAAAAAAAAAAAAAAAAAAA==$AAAA');
    if (!admin || !ok) return res.status(401).json({ error: 'Incorrect username or password.' });
    await prisma.adminUser.update({ where: { id: admin.id }, data: { lastLoginAt: new Date() } });
    setSessionCookie(res, createSessionToken(admin.id, admin.username), isSecure(req));
    res.json({ ok: true, username: admin.username });
  });

  r.post('/logout', (_req, res) => {
    res.clearCookie(SESSION_COOKIE, { path: '/' });
    res.json({ ok: true });
  });

  r.get('/me', (req, res) => {
    const s = readSessionToken(req.cookies?.[SESSION_COOKIE]);
    if (!s) return res.status(401).json({ error: 'Not signed in.' });
    res.json({ username: s.u });
  });

  // Everything below requires an admin session.
  r.use(requireAdmin);

  // ------------------------------------------------------------- stats
  r.get('/stats', async (_req, res) => {
    const [questions, words, sessions, byGame, recent] = await Promise.all([
      prisma.question.count(),
      prisma.drawingWord.count(),
      prisma.gameSession.count(),
      prisma.gameSession.groupBy({ by: ['gameId'], _count: { _all: true }, _avg: { playerCount: true } }),
      prisma.gameSession.findMany({ orderBy: { endedAt: 'desc' }, take: 10, include: { players: { orderBy: { rank: 'asc' }, take: 1 } } }),
    ]);
    const live = rooms.all();
    res.json({
      content: { questions, words },
      live: { rooms: live.length, players: live.reduce((n, room) => n + room.connectedPlayerCount(), 0) },
      sessions,
      byGame: byGame.map((g) => ({ gameId: g.gameId, plays: g._count._all, avgPlayers: Math.round((g._avg.playerCount ?? 0) * 10) / 10 })),
      recent: recent.map((s) => ({ id: s.id, gameId: s.gameId, roomCode: s.roomCode, playerCount: s.playerCount, endedAt: s.endedAt, winner: s.players[0]?.nickname ?? null })),
    });
  });

  // ------------------------------------------------------------- games
  r.get('/games', async (_req, res) => {
    const rows = await prisma.game.findMany({ orderBy: [{ collectionId: 'asc' }, { sortOrder: 'asc' }] });
    res.json({
      games: rows.map((g) => ({
        id: g.id,
        name: g.name,
        collection: g.collectionId,
        active: g.active,
        implemented: !!getGameMeta(g.id) && GAME_CATALOG.some((m) => m.id === g.id),
        defaultSettings: JSON.parse(g.defaultSettings || '{}'),
        settingsSchema: getGameMeta(g.id)?.settings ?? [],
      })),
    });
  });

  r.patch('/games/:id', async (req, res) => {
    const body = z.object({ active: z.boolean().optional(), defaultSettings: z.record(z.unknown()).optional() }).safeParse(req.body);
    if (!body.success) return bad(res, body.error);
    const meta = getGameMeta(req.params.id);
    const data: { active?: boolean; defaultSettings?: string } = {};
    if (body.data.active !== undefined) data.active = body.data.active;
    if (body.data.defaultSettings && meta) data.defaultSettings = JSON.stringify(sanitizeSettings(meta, body.data.defaultSettings));
    try {
      await prisma.game.update({ where: { id: req.params.id }, data });
    } catch {
      return res.status(404).json({ error: 'Game not found.' });
    }
    await refreshGameStatus();
    res.json({ ok: true });
  });

  // ------------------------------------------------------------- categories
  r.get('/categories', async (_req, res) => {
    const cats = await prisma.questionCategory.findMany({ orderBy: { name: 'asc' }, include: { _count: { select: { questions: true } } } });
    res.json({ categories: cats.map((c) => ({ id: c.id, name: c.name, questions: c._count.questions })) });
  });

  r.post('/categories', async (req, res) => {
    const body = z.object({ name: z.string().min(2).max(60) }).safeParse(req.body);
    if (!body.success) return bad(res, body.error);
    const id = await categoryId(body.data.name.trim());
    res.json({ ok: true, id });
  });

  // ------------------------------------------------------------- questions
  r.get('/questions', async (req, res) => {
    const q = z
      .object({
        search: z.string().max(100).optional(),
        category: z.string().max(60).optional(),
        difficulty: z.enum(['easy', 'medium', 'hard']).optional(),
        type: z.enum(['multiple_choice', 'true_false', 'numeric', 'text']).optional(),
        page: z.coerce.number().int().min(1).default(1),
      })
      .safeParse(req.query);
    if (!q.success) return bad(res, q.error);
    const where = {
      game: 'brain-battle',
      ...(q.data.search ? { text: { contains: q.data.search } } : {}),
      ...(q.data.category ? { category: { name: q.data.category } } : {}),
      ...(q.data.difficulty ? { difficulty: q.data.difficulty } : {}),
      ...(q.data.type ? { type: q.data.type } : {}),
    };
    const pageSize = 25;
    const [total, rows] = await Promise.all([
      prisma.question.count({ where }),
      prisma.question.findMany({ where, include: { category: true }, orderBy: { id: 'desc' }, skip: (q.data.page - 1) * pageSize, take: pageSize }),
    ]);
    res.json({ total, page: q.data.page, pageSize, questions: rows.map(serializeQuestion) });
  });

  r.post('/questions', async (req, res) => {
    const parsed = questionInput.safeParse(req.body);
    if (!parsed.success) return bad(res, parsed.error);
    const created = await prisma.question.create({ data: { ...(await questionData(parsed.data)), game: 'brain-battle' } });
    res.json({ ok: true, id: created.id });
  });

  r.put('/questions/:id', async (req, res) => {
    const parsed = questionInput.safeParse(req.body);
    if (!parsed.success) return bad(res, parsed.error);
    try {
      await prisma.question.update({ where: { id: idParam(req) }, data: await questionData(parsed.data) });
    } catch {
      return res.status(404).json({ error: 'Question not found.' });
    }
    res.json({ ok: true });
  });

  r.delete('/questions/:id', async (req, res) => {
    try {
      await prisma.question.delete({ where: { id: idParam(req) } });
    } catch {
      return res.status(404).json({ error: 'Question not found.' });
    }
    res.json({ ok: true });
  });

  r.get('/questions/export', async (_req, res) => {
    const rows = await prisma.question.findMany({ where: { game: 'brain-battle' }, include: { category: true }, orderBy: { id: 'asc' } });
    res.setHeader('Content-Disposition', 'attachment; filename="duatigasepuluh-questions.json"');
    res.json(
      rows.map((row) => {
        const { id: _id, ...rest } = serializeQuestion(row);
        return rest;
      }),
    );
  });

  r.post('/questions/import', async (req, res) => {
    const parsed = z.array(questionInput).max(5000).safeParse(req.body);
    if (!parsed.success) return bad(res, parsed.error);
    let created = 0;
    let skipped = 0;
    for (const q of parsed.data) {
      const exists = await prisma.question.findFirst({ where: { text: q.text, language: q.language, game: 'brain-battle' } });
      if (exists) {
        skipped++;
        continue;
      }
      await prisma.question.create({ data: { ...(await questionData(q)), game: 'brain-battle' } });
      created++;
    }
    res.json({ ok: true, created, skipped });
  });

  // ------------------------------------------------------------- drawing words
  r.get('/words', async (req, res) => {
    const search = typeof req.query.search === 'string' ? req.query.search.slice(0, 40) : '';
    const words = await prisma.drawingWord.findMany({ where: search ? { word: { contains: search } } : {}, orderBy: { word: 'asc' } });
    res.json({ words });
  });

  r.post('/words', async (req, res) => {
    const parsed = wordInput.safeParse(req.body);
    if (!parsed.success) return bad(res, parsed.error);
    try {
      const w = await prisma.drawingWord.create({ data: { ...parsed.data, word: parsed.data.word.trim().toLowerCase() } });
      res.json({ ok: true, id: w.id });
    } catch {
      res.status(409).json({ error: 'That word already exists.' });
    }
  });

  r.put('/words/:id', async (req, res) => {
    const parsed = wordInput.safeParse(req.body);
    if (!parsed.success) return bad(res, parsed.error);
    try {
      await prisma.drawingWord.update({ where: { id: idParam(req) }, data: { ...parsed.data, word: parsed.data.word.trim().toLowerCase() } });
    } catch {
      return res.status(404).json({ error: 'Word not found or duplicate.' });
    }
    res.json({ ok: true });
  });

  r.delete('/words/:id', async (req, res) => {
    try {
      await prisma.drawingWord.delete({ where: { id: idParam(req) } });
    } catch {
      return res.status(404).json({ error: 'Word not found.' });
    }
    res.json({ ok: true });
  });

  r.get('/words/export', async (_req, res) => {
    const words = await prisma.drawingWord.findMany({ orderBy: { word: 'asc' } });
    res.setHeader('Content-Disposition', 'attachment; filename="duatigasepuluh-drawing-words.json"');
    res.json(words.map(({ word, difficulty, category, hint, language, active }) => ({ word, difficulty, category, hint, language, active })));
  });

  r.post('/words/import', async (req, res) => {
    const parsed = z.array(wordInput).max(5000).safeParse(req.body);
    if (!parsed.success) return bad(res, parsed.error);
    let created = 0;
    for (const w of parsed.data) {
      const word = w.word.trim().toLowerCase();
      const existing = await prisma.drawingWord.findUnique({ where: { word_language: { word, language: w.language } } });
      if (existing) continue;
      await prisma.drawingWord.create({ data: { ...w, word } });
      created++;
    }
    res.json({ ok: true, created, skipped: parsed.data.length - created });
  });

  return r;
}
