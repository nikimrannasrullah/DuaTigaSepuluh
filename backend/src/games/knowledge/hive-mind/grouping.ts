import { levenshtein, normalizeAnswer } from '@dts/shared';

/** Matching key for an answer: normalised, with a simple plural "s" removed ("bananas" → "banana"). */
export function answerKey(text: string): string {
  return normalizeAnswer(text)
    .split(' ')
    .map((w) => (w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w))
    .join(' ');
}

/** Two keys are the same answer if identical, identical without spaces, or a small typo apart. */
export function sameAnswer(a: string, b: string): boolean {
  if (!a || !b) return false;
  if (a === b || a.replace(/ /g, '') === b.replace(/ /g, '')) return true;
  const len = Math.min(a.length, b.length);
  const d = levenshtein(a, b);
  return (len >= 5 && d <= 1) || (len >= 9 && d <= 2);
}

/** Group answers automatically. Returns lists of player ids, in order of first appearance. */
export function autoGroup(answers: { playerId: string; text: string }[]): string[][] {
  const groups: { key: string; ids: string[] }[] = [];
  for (const a of answers) {
    const key = answerKey(a.text);
    const g = groups.find((x) => sameAnswer(x.key, key));
    if (g) g.ids.push(a.playerId);
    else groups.push({ key, ids: [a.playerId] });
  }
  return groups.map((g) => g.ids);
}
