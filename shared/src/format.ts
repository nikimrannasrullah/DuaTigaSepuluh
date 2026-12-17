/** True when a numeric question asks for a year ("In which year…", "When was…"), so its answer is shown as 1939, not 1,939. */
export function isYearQuestion(questionText: string, unit?: string | null): boolean {
  if (unit && !/^(bc|ad|bce|ce)$/i.test(unit.trim())) return false;
  return /\b(what|which) year\b/i.test(questionText) || /^\s*when\b/i.test(questionText);
}

/**
 * Format a number for display. Thousands separators are used (384,400) except for years (1939).
 */
export function formatNumber(n: number, opts: { year?: boolean } = {}): string {
  if (opts.year && Number.isInteger(n) && Math.abs(n) < 10000) return String(n);
  return n.toLocaleString('en-US', { maximumFractionDigits: 2 });
}
