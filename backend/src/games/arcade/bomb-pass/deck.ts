import { pickFresh, shuffleWith } from '../../../services/fresh.js';
import { BOMB_FACTS, BOMB_KINDS } from './questions.js';

export interface BuiltQuestion {
  /** Content id (for no-repeat tracking). */
  key: string;
  text: string;
  choices: string[];
  correct: number;
}

/** Kinds that overlap, so one can never be a wrong answer for the other. */
const CONFLICTS: Record<string, string[]> = {
  'a fruit': ['a vegetable', 'a drink'],
  'a vegetable': ['a fruit'],
  'an animal': ['a bird'],
  'a bird': ['an animal'],
  'a drink': ['a fruit'],
};

interface Entry {
  key: string;
  build: (random: () => number) => Omit<BuiltQuestion, 'key'>;
}

function withChoices(text: string, correct: string, wrong: string[], random: () => number): Omit<BuiltQuestion, 'key'> {
  const choices = shuffleWith([correct, ...wrong.slice(0, 2)], random);
  return { text, choices, correct: choices.indexOf(correct) };
}

const kindNames = Object.keys(BOMB_KINDS);

export const BOMB_DECK: Entry[] = [
  ...BOMB_FACTS.map(([q, correct, ...wrong], i) => ({ key: `f${i}`, build: (r: () => number) => withChoices(q, correct, shuffleWith([...wrong], r), r) })),
  ...kindNames.flatMap((kind) =>
    BOMB_KINDS[kind].map((item) => ({
      key: `k:${kind}:${item}`,
      build: (r: () => number) => {
        const banned = new Set([kind, ...(CONFLICTS[kind] ?? [])]);
        const others = shuffleWith(kindNames.filter((k) => !banned.has(k)), r).slice(0, 2);
        const wrong = others.map((k) => BOMB_KINDS[k][Math.floor(r() * BOMB_KINDS[k].length)]);
        return withChoices(`Which of these is ${kind}?`, item, wrong, r);
      },
    })),
  ),
];

/** Quick mental maths, generated fresh every time. */
export function mathQuestion(random: () => number): Omit<BuiltQuestion, 'key'> {
  const n = (lo: number, hi: number) => lo + Math.floor(random() * (hi - lo + 1));
  const kind = n(0, 2);
  let a: number, b: number, text: string, answer: number;
  if (kind === 0) {
    a = n(3, 25);
    b = n(3, 25);
    text = `${a} + ${b} = ?`;
    answer = a + b;
  } else if (kind === 1) {
    a = n(10, 40);
    b = n(2, a - 1);
    text = `${a} − ${b} = ?`;
    answer = a - b;
  } else {
    a = n(2, 9);
    b = n(2, 9);
    text = `${a} × ${b} = ?`;
    answer = a * b;
  }
  const wrong = new Set<number>();
  while (wrong.size < 2) {
    const w = answer + (random() < 0.5 ? -1 : 1) * n(1, kind === 2 ? 6 : 3);
    if (w !== answer && w >= 0) wrong.add(w);
  }
  return withChoices(text, String(answer), [...wrong].map(String), random);
}

/** Total distinct written questions (maths comes on top and never runs out). */
export const DECK_SIZE = BOMB_DECK.length;

export const MATH_SHARE = 0.2;

export function drawQuestion(seen: Set<string>, random: () => number): BuiltQuestion {
  if (random() < MATH_SHARE) return { key: 'math', ...mathQuestion(random) };
  const [entry] = pickFresh(BOMB_DECK, 1, seen, (e) => e.key, random);
  return { key: entry.key, ...entry.build(random) };
}
