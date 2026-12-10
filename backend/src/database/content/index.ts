import { QUESTIONS_A } from './questions-a';
import { QUESTIONS_B } from './questions-b';
import type { QuestionRow } from './types';
import type { QuestionInput } from '../../api/schemas';

export { DRAWING_WORDS } from './drawing-words';
export { DRAWING_HINTS } from './drawing-hints';
export { ESTIMATION_QUESTIONS } from './estimation-questions';
export { CAPTION_SCENES, STORY_STARTERS } from './creative-prompts';

const DIFF = { e: 'easy', m: 'medium', h: 'hard' } as const;

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

function seededShuffle<T>(arr: T[], seed: number): T[] {
  let a = seed || 1;
  const rand = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function toQuestionInput(category: string, row: QuestionRow): QuestionInput {
  const base = { category, difficulty: DIFF[row[1]], language: 'en', text: row[2], active: true };
  switch (row[0]) {
    case 'mc': {
      const correct = row[3][0];
      const choices = seededShuffle(row[3], hash(row[2]));
      return { ...base, type: 'multiple_choice', choices, answer: choices.indexOf(correct), explanation: row[4] ?? null };
    }
    case 'tf':
      return { ...base, type: 'true_false', answer: row[3], explanation: row[4] ?? null };
    case 'num':
      return { ...base, type: 'numeric', answer: row[3], tolerance: row[4], unit: row[5] || null, explanation: row[6] ?? null };
    case 'txt':
      return { ...base, type: 'text', answer: row[3], explanation: row[4] ?? null };
  }
}

export function builtInQuestions(): QuestionInput[] {
  const out: QuestionInput[] = [];
  for (const bank of [QUESTIONS_A, QUESTIONS_B]) {
    for (const [category, rows] of Object.entries(bank)) for (const row of rows) out.push(toQuestionInput(category, row));
  }
  return out;
}
