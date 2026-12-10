import { z } from 'zod';
import type { Difficulty, QuestionType } from '@dts/shared';
import { prisma } from '../database/client.js';

export interface QuestionRecord {
  id: string;
  type: QuestionType;
  text: string;
  category: string;
  difficulty: Difficulty;
  choices?: string[];
  /** index | boolean | number | accepted strings */
  answer: number | boolean | string[];
  tolerance?: number;
  unit?: string;
  explanation?: string;
}

export interface QuestionQuery {
  game: string;
  language: string;
  difficulty: string; // 'mixed' or a Difficulty
  category: string; // 'all' or a category name
  count: number;
}

export interface WordQuery {
  language: string;
  difficulty: string;
  count: number;
}

export interface DrawingWordRecord {
  word: string;
  hint: string | null;
}

/** Abstraction over built-in game content so game modules can be tested without a database. */
export interface ContentService {
  getQuestions(q: QuestionQuery): Promise<QuestionRecord[]>;
  getDrawingWords(q: WordQuery): Promise<DrawingWordRecord[]>;
  getCaptionScenes(count: number): Promise<{ emoji: string; scenario: string }[]>;
  getStoryStarter(): Promise<string | null>;
}

const choicesSchema = z.array(z.string().min(1)).min(2).max(6);

/** Parse and validate the JSON `answer` column for a question type. Returns null if invalid. */
export function parseAnswer(type: string, raw: string, choiceCount: number): QuestionRecord['answer'] | null {
  let v: unknown;
  try {
    v = JSON.parse(raw);
  } catch {
    return null;
  }
  switch (type) {
    case 'multiple_choice':
      return Number.isInteger(v) && (v as number) >= 0 && (v as number) < choiceCount ? (v as number) : null;
    case 'true_false':
      return typeof v === 'boolean' ? v : null;
    case 'numeric':
      return typeof v === 'number' && Number.isFinite(v) ? v : null;
    case 'text': {
      const r = z.array(z.string().min(1)).min(1).safeParse(v);
      return r.success ? r.data : null;
    }
    default:
      return null;
  }
}

export function shuffle<T>(arr: T[], random: () => number = Math.random): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export class PrismaContentService implements ContentService {
  async getQuestions(q: QuestionQuery): Promise<QuestionRecord[]> {
    const base = { game: q.game, language: q.language, active: true };
    const filters = [
      { ...base, ...(q.difficulty !== 'mixed' ? { difficulty: q.difficulty } : {}), ...(q.category !== 'all' ? { category: { name: q.category } } : {}) },
      { ...base, ...(q.category !== 'all' ? { category: { name: q.category } } : {}) },
      base,
    ];
    const chosen = new Map<number, true>();
    // Relax filters progressively so a narrow selection still yields a full game.
    for (const where of filters) {
      if (chosen.size >= q.count) break;
      const ids = await prisma.question.findMany({ where, select: { id: true } });
      for (const { id } of shuffle(ids)) {
        if (chosen.size >= q.count) break;
        chosen.set(id, true);
      }
    }
    const rows = await prisma.question.findMany({ where: { id: { in: [...chosen.keys()] } }, include: { category: true } });
    const out: QuestionRecord[] = [];
    for (const r of shuffle(rows)) {
      let choices: string[] | undefined;
      if (r.type === 'multiple_choice') {
        const parsed = choicesSchema.safeParse(safeJson(r.choices));
        if (!parsed.success) continue;
        choices = parsed.data;
      }
      const answer = parseAnswer(r.type, r.answer, choices?.length ?? 0);
      if (answer === null) continue;
      out.push({
        id: String(r.id),
        type: r.type as QuestionType,
        text: r.text,
        category: r.category.name,
        difficulty: r.difficulty as Difficulty,
        choices,
        answer,
        tolerance: r.tolerance ?? undefined,
        unit: r.unit ?? undefined,
        explanation: r.explanation ?? undefined,
      });
    }
    return out;
  }

  async getDrawingWords(q: WordQuery): Promise<DrawingWordRecord[]> {
    const where = { language: q.language, active: true, ...(q.difficulty !== 'mixed' ? { difficulty: q.difficulty } : {}) };
    const select = { word: true, hint: true } as const;
    let rows = await prisma.drawingWord.findMany({ where, select });
    if (rows.length < q.count) rows = await prisma.drawingWord.findMany({ where: { language: q.language, active: true }, select });
    return shuffle(rows.map((r) => ({ word: r.word, hint: r.hint?.trim() || null }))).slice(0, q.count);
  }
  async getCaptionScenes(count: number): Promise<{ emoji: string; scenario: string }[]> {
    const rows = await prisma.captionPrompt.findMany({ where: { active: true }, select: { prompt: true, scenario: true } });
    return shuffle(rows).slice(0, count).map((r) => ({ emoji: r.prompt, scenario: r.scenario }));
  }

  async getStoryStarter(): Promise<string | null> {
    const rows = await prisma.storyPrompt.findMany({ where: { active: true }, select: { starter: true } });
    return rows.length ? shuffle(rows)[0].starter : null;
  }

}

function safeJson(s: string | null): unknown {
  if (!s) return null;
  try {
    return JSON.parse(s);
  } catch {
    return null;
  }
}
