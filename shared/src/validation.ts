/** Shared validation rules used by both the controller UI (for instant feedback) and the server (authoritative). */

export const ROOM_CODE_LENGTH = 4;
/** No I, O, 0, 1 to avoid confusion when reading a code off a TV. */
export const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
export const ROOM_CODE_RE = new RegExp(`^[${ROOM_CODE_ALPHABET}]{${ROOM_CODE_LENGTH}}$`);

export const NICKNAME_MIN = 1;
export const NICKNAME_MAX = 16;

export function normalizeRoomCode(input: string): string {
  return String(input ?? '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, ROOM_CODE_LENGTH);
}

/** Collapse whitespace, strip control characters and angle brackets. */
export function cleanNickname(input: string): string {
  return String(input ?? '')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001F\u007F<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, NICKNAME_MAX);
}

export function validateNickname(input: string): { ok: true; value: string } | { ok: false; error: string } {
  const value = cleanNickname(input);
  if (value.length < NICKNAME_MIN) return { ok: false, error: 'Please enter a nickname.' };
  if (!/[\p{L}\p{N}]/u.test(value)) return { ok: false, error: 'Nickname needs at least one letter or number.' };
  return { ok: true, value };
}

/** Free text from players (guesses, answers, captions). */
export function cleanText(input: unknown, max: number): string {
  return String(input ?? '')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
}

/** Lower-case, strip accents and punctuation: used for answer and guess matching. */
export function normalizeAnswer(input: string): string {
  return String(input ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .replace(/\b(the|a|an)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[b.length];
}
