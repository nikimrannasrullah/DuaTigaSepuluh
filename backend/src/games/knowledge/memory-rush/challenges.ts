import { MEMORY_COLORS, type MemoryChallengeKind, type MemoryItem, type MemoryRushChallenge } from '@dts/shared';

/** Simple, universally recognisable things. Emoji render on every modern phone and TV browser. */
export const MEMORY_POOL: { symbol: string; name: string }[] = [
  { symbol: '🍎', name: 'Apple' }, { symbol: '🍌', name: 'Banana' }, { symbol: '🍉', name: 'Watermelon' }, { symbol: '🍇', name: 'Grapes' },
  { symbol: '🥕', name: 'Carrot' }, { symbol: '🍕', name: 'Pizza' }, { symbol: '🍩', name: 'Donut' }, { symbol: '🧁', name: 'Cupcake' },
  { symbol: '🐱', name: 'Cat' }, { symbol: '🐶', name: 'Dog' }, { symbol: '🐸', name: 'Frog' }, { symbol: '🐼', name: 'Panda' },
  { symbol: '🐙', name: 'Octopus' }, { symbol: '🐢', name: 'Turtle' }, { symbol: '🦋', name: 'Butterfly' }, { symbol: '🐝', name: 'Bee' },
  { symbol: '⚽', name: 'Football' }, { symbol: '🏀', name: 'Basketball' }, { symbol: '🎸', name: 'Guitar' }, { symbol: '🎈', name: 'Balloon' },
  { symbol: '🚗', name: 'Car' }, { symbol: '🚀', name: 'Rocket' }, { symbol: '✈️', name: 'Plane' }, { symbol: '🚲', name: 'Bicycle' },
  { symbol: '⭐', name: 'Star' }, { symbol: '🌙', name: 'Moon' }, { symbol: '☀️', name: 'Sun' }, { symbol: '🌈', name: 'Rainbow' },
  { symbol: '🔑', name: 'Key' }, { symbol: '⏰', name: 'Clock' }, { symbol: '📚', name: 'Books' }, { symbol: '🎁', name: 'Present' },
];

const KINDS: MemoryChallengeKind[] = ['missing', 'count', 'order', 'color'];
const COLOR_KEYS = Object.keys(MEMORY_COLORS);
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

export interface BuiltChallenge extends MemoryRushChallenge {
  correctIndex: number;
}

export function itemLabel(i: { symbol: string; name: string }): string {
  return `${i.symbol} ${i.name}`;
}

function shuffle<T>(arr: T[], random: () => number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Item count for a round: fixed per difficulty, or growing from 4 to 8 when "Getting harder". */
export function itemCount(difficulty: string, round: number, totalRounds: number): number {
  if (difficulty === 'easy') return 4;
  if (difficulty === 'medium') return 6;
  if (difficulty === 'hard') return 8;
  return Math.min(8, 4 + Math.floor(((round - 1) / Math.max(1, totalRounds - 1)) * 4.99));
}

/** Cycle through the challenge kinds (from a random starting point) so every type appears. */
export function kindForRound(round: number, offset: number): MemoryChallengeKind {
  return KINDS[(round - 1 + offset) % KINDS.length];
}

/** Build one challenge. Pure apart from `random`, so it is easy to test. */
export function buildChallenge(kind: MemoryChallengeKind, n: number, random: () => number): BuiltChallenge {
  const pool = shuffle(MEMORY_POOL, random);
  const plain = (x: { symbol: string; name: string }): MemoryItem => ({ ...x, color: 'none' });
  if (kind === 'missing') {
    const shown = pool.slice(0, n);
    const absent = pool[n];
    const options = shuffle([...shuffle(shown, random).slice(0, 3), absent], random);
    return { kind, items: shown.map(plain), question: 'Which one was NOT shown?', choices: options.map(itemLabel), correctIndex: options.indexOf(absent) };
  }
  if (kind === 'count') {
    const target = pool[0];
    const k = 2 + Math.floor(random() * Math.min(4, n - 1)); // 2..5 copies
    const others = pool.slice(1, 1 + (n - k));
    const items = shuffle([...Array.from({ length: k }, () => target), ...others], random).map(plain);
    const lo = Math.max(1, k - 1 - Math.floor(random() * 2));
    const nums = [lo, lo + 1, lo + 2, lo + 3];
    return { kind, items, question: `How many ${target.symbol} ${target.name.toLowerCase()} were there?`, choices: nums.map(String), correctIndex: nums.indexOf(k) };
  }
  if (kind === 'order') {
    const seq = pool.slice(0, Math.max(4, n));
    const at = Math.floor(random() * (seq.length - 1));
    const answer = seq[at + 1];
    // Prefer other items from the sequence; top up with unseen items for short sequences.
    const fromSeq = shuffle(seq.filter((_, i) => i !== at + 1 && i !== at), random);
    const distractors = [...fromSeq, ...pool.slice(seq.length)].slice(0, 3);
    const options = shuffle([answer, ...distractors], random);
    return { kind, items: seq.map(plain), question: `What came right after ${itemLabel(seq[at])}?`, choices: options.map(itemLabel), correctIndex: options.indexOf(answer) };
  }
  // colour
  const count = Math.min(n, COLOR_KEYS.length);
  const colors = shuffle(COLOR_KEYS, random).slice(0, count);
  const items = pool.slice(0, count).map((x, i) => ({ ...x, color: colors[i] }));
  const target = items[Math.floor(random() * items.length)];
  const options = shuffle([target.color, ...shuffle(COLOR_KEYS.filter((c) => c !== target.color), random).slice(0, 3)], random);
  return { kind, items, question: `What colour was the ${target.symbol} ${target.name.toLowerCase()}?`, choices: options.map(cap), correctIndex: options.indexOf(target.color) };
}
