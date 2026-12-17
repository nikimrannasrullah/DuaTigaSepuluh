import { formatNumber, isYearQuestion, normalizeAnswer, levenshtein } from '@dts/shared';
import type { QuestionRecord } from '../../../services/content.js';

/** Spec §7: score = 500 + round(500 × remainingTime / maxQuestionTime), max 1000, min 500 for a correct answer. */
export function speedScore(remainingMs: number, maxMs: number): number {
  if (maxMs <= 0) return 500;
  const ratio = Math.min(1, Math.max(0, remainingMs / maxMs));
  return 500 + Math.round(500 * ratio);
}

export interface SubmittedAnswer {
  choice?: number;
  value?: string;
}

/** Server-side answer validation. Returns null if the submission is malformed for the question type. */
export function checkAnswer(q: QuestionRecord, a: SubmittedAnswer): { correct: boolean; display: string } | null {
  switch (q.type) {
    case 'multiple_choice': {
      if (!Number.isInteger(a.choice) || a.choice! < 0 || a.choice! >= (q.choices?.length ?? 0)) return null;
      return { correct: a.choice === q.answer, display: q.choices![a.choice!] };
    }
    case 'true_false': {
      if (a.choice !== 0 && a.choice !== 1) return null;
      const picked = a.choice === 0; // 0 = True, 1 = False
      return { correct: picked === q.answer, display: picked ? 'True' : 'False' };
    }
    case 'numeric': {
      const raw = String(a.value ?? '').replace(/[,\s]/g, '');
      if (!/^-?\d+(\.\d+)?$/.test(raw)) return null;
      const n = Number(raw);
      const tol = q.tolerance ?? 0;
      return { correct: Math.abs(n - (q.answer as number)) <= tol + 1e-9, display: raw };
    }
    case 'text': {
      const given = normalizeAnswer(String(a.value ?? ''));
      if (!given) return null;
      const accepted = (q.answer as string[]).map(normalizeAnswer);
      // Allow one typo for longer answers so "Mississipi" still counts.
      const correct = accepted.some((acc) => acc === given || (acc.length >= 6 && levenshtein(acc, given) <= 1));
      return { correct, display: String(a.value).slice(0, 60) };
    }
  }
}

export function correctAnswerText(q: QuestionRecord): string {
  switch (q.type) {
    case 'multiple_choice':
      return q.choices![q.answer as number];
    case 'true_false':
      return q.answer ? 'True' : 'False';
    case 'numeric':
      return `${formatNumber(q.answer as number, { year: isYearQuestion(q.text, q.unit) })}${q.unit ? ` ${q.unit}` : ''}`;
    case 'text':
      return (q.answer as string[])[0];
  }
}
