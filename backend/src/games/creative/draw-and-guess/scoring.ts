import { levenshtein, normalizeAnswer } from '@dts/shared';

/** Guesser points: 300–1000 depending on remaining time, plus a small bonus for the first correct guess. */
export function guesserScore(remainingMs: number, drawMs: number, isFirst: boolean): number {
  const ratio = drawMs > 0 ? Math.min(1, Math.max(0, remainingMs / drawMs)) : 0;
  return 300 + Math.round(700 * ratio) + (isFirst ? 100 : 0);
}

/** Drawer points: rewarded for how many guessers got it (max 800), plus 200 if at least one did. */
export function drawerScore(correctCount: number, guesserCount: number): number {
  if (correctCount <= 0 || guesserCount <= 0) return 0;
  return 200 + Math.round((600 * Math.min(correctCount, guesserCount)) / guesserCount);
}

export function compareGuess(guess: string, word: string): 'correct' | 'close' | 'wrong' {
  const g = normalizeAnswer(guess);
  const w = normalizeAnswer(word);
  if (!g) return 'wrong';
  if (g === w || g.replace(/ /g, '') === w.replace(/ /g, '')) return 'correct';
  const dist = levenshtein(g, w);
  if ((w.length >= 4 && dist <= 1) || (w.length >= 8 && dist <= 2)) return 'close';
  return 'wrong';
}

/** Mask a word for hints. Spaces and punctuation are always shown; `revealed` letter indexes are shown. */
export function maskWord(word: string, revealed: Set<number>): string[] {
  return [...word].map((ch, i) => (/[\p{L}\p{N}]/u.test(ch) ? (revealed.has(i) ? ch : '_') : ch));
}
