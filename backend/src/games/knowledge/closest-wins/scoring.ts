/** Parse a typed guess. Accepts "1,234", "1 234", "42.5". Returns null for anything else. */
export function parseGuess(raw: unknown): number | null {
  if (typeof raw !== 'string' && typeof raw !== 'number') return null;
  const s = String(raw).replace(/[,\s]/g, '').slice(0, 20);
  if (!/^-?\d+(\.\d+)?$/.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) && Math.abs(n) < 1e12 ? n : null;
}

/**
 * Points for one guess.
 * - Accuracy: up to 600 points, falling off with relative error (half points at 25% off, nothing beyond 100% off).
 * - Placement: the closest guess gets 400, second 250, third 150 (ties share).
 * - Exact answer: +200 bonus.
 */
export function closestPoints(guess: number, answer: number, place: number): { points: number; exact: boolean } {
  const diff = Math.abs(guess - answer);
  const scale = Math.max(Math.abs(answer), 1);
  const rel = diff / scale;
  const accuracy = rel >= 1 ? 0 : Math.round(600 * Math.pow(1 - rel, 2.4));
  const placement = place === 1 ? 400 : place === 2 ? 250 : place === 3 ? 150 : 0;
  const exact = diff < 1e-9;
  return { points: accuracy + placement + (exact ? 200 : 0), exact };
}
