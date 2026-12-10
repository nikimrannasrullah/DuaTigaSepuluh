import type { CollectionId } from './brand';

/** Declarative description of a game setting. The host UI renders it, the server validates against it. */
export type SettingField =
  | { key: string; label: string; type: 'number'; min: number; max: number; step?: number; default: number; unit?: string; help?: string }
  | { key: string; label: string; type: 'select'; options: { value: string; label: string }[]; default: string; help?: string }
  | { key: string; label: string; type: 'toggle'; default: boolean; help?: string };

export type GameSettings = Record<string, number | string | boolean>;

export type GameId =
  | 'brain-battle'
  | 'closest-wins'
  | 'memory-rush'
  | 'draw-and-guess'
  | 'caption-battle'
  | 'story-chain'
  | 'reaction-rush'
  | 'tap-frenzy'
  | 'pattern-memory';

export interface GameMeta {
  id: GameId;
  collection: CollectionId;
  name: string;
  tagline: string;
  description: string;
  minPlayers: number;
  maxPlayers: number;
  /** Human readable estimate, e.g. "5–15 min". */
  duration: string;
  /** Short how-to-play lines shown on the instruction screen (host + phones). */
  instructions: string[];
  /** Controls hint shown on phones. */
  controls: string;
  settings: SettingField[];
}

const DIFFICULTY_OPTIONS = [
  { value: 'mixed', label: 'Mixed' },
  { value: 'easy', label: 'Easy' },
  { value: 'medium', label: 'Medium' },
  { value: 'hard', label: 'Hard' },
];

export const QUESTION_CATEGORIES = [
  'General Knowledge', 'Geography', 'Science', 'History', 'Technology', 'Movies',
  'Music', 'Sports', 'Food', 'Animals', 'Mathematics', 'Logic',
] as const;

/**
 * Catalogue of games that are implemented and playable.
 * Only games listed here are shown in the UI. Unfinished games are never listed.
 */
export const GAME_CATALOG: GameMeta[] = [
  {
    id: 'brain-battle',
    collection: 'knowledge',
    name: 'Brain Battle',
    tagline: 'The quiz show where speed pays.',
    description: 'Answer trivia questions on your phone. Correct answers score up to 1,000 points, and faster is better.',
    minPlayers: 1,
    maxPlayers: 30,
    duration: '5–15 min',
    instructions: [
      'A question appears on the big screen.',
      'Answer on your phone before the timer runs out.',
      'Correct answers score 500 to 1,000 points. The faster you are, the more you get.',
    ],
    controls: 'Tap an answer, or type it and press Submit.',
    settings: [
      { key: 'rounds', label: 'Questions', type: 'number', min: 5, max: 30, step: 1, default: 10 },
      { key: 'questionTime', label: 'Time per question', type: 'number', min: 10, max: 60, step: 5, default: 20, unit: 's' },
      { key: 'difficulty', label: 'Difficulty', type: 'select', options: DIFFICULTY_OPTIONS, default: 'mixed' },
      {
        key: 'category',
        label: 'Category',
        type: 'select',
        options: [{ value: 'all', label: 'All categories' }, ...QUESTION_CATEGORIES.map((c) => ({ value: c, label: c }))],
        default: 'all',
      },
      { key: 'language', label: 'Language', type: 'select', options: [{ value: 'en', label: 'English' }], default: 'en' },
    ],
  },
  {
    id: 'draw-and-guess',
    collection: 'creative',
    name: 'Draw & Guess',
    tagline: 'Sketch it. Guess it. Laugh about it.',
    description: 'One player draws a secret word on their phone while everyone else races to guess it.',
    minPlayers: 2,
    maxPlayers: 30,
    duration: '5–15 min',
    instructions: [
      'One player gets a secret word and draws it on their phone.',
      'The drawing appears live on the big screen.',
      'Everyone else types guesses. Faster correct guesses score more, and the artist scores too.',
    ],
    controls: 'Artist: draw with your finger. Guessers: type a guess and press Send.',
    settings: [
      { key: 'turns', label: 'Drawing turns', type: 'number', min: 2, max: 30, step: 1, default: 6, help: 'Players take turns drawing in a fair rotation.' },
      { key: 'drawTime', label: 'Drawing time', type: 'number', min: 30, max: 150, step: 10, default: 80, unit: 's' },
      { key: 'difficulty', label: 'Word difficulty', type: 'select', options: DIFFICULTY_OPTIONS, default: 'mixed' },
      { key: 'clue', label: 'Word clue', type: 'toggle', default: true, help: 'Show guessers a subtle clue about the word.' },
      { key: 'hints', label: 'Letter hints', type: 'toggle', default: true, help: 'Reveal letters as time runs down.' },
      {
        key: 'limitedInk',
        label: 'Limited ink',
        type: 'select',
        options: [
          { value: 'off', label: 'Off' },
          { value: 'sometimes', label: 'Some turns' },
          { value: 'always', label: 'Every turn' },
        ],
        default: 'sometimes',
        help: 'Ink turns allow only a few lines, so every stroke counts.',
      },
    ],
  },
  {
    id: 'reaction-rush',
    collection: 'arcade',
    name: 'Reaction Rush',
    tagline: 'Wait for green. Then tap like lightning.',
    description: 'Hold your phone ready. When the screen turns green, tap as fast as you can. Tap early and it is a false start!',
    minPlayers: 1,
    maxPlayers: 30,
    duration: '2–5 min',
    instructions: [
      'Watch your phone and the big screen.',
      'When it turns GREEN, tap as fast as you can.',
      'Tapping before green is a false start and costs points.',
    ],
    controls: 'Tap anywhere on the big button.',
    settings: [
      { key: 'rounds', label: 'Rounds', type: 'number', min: 3, max: 15, step: 1, default: 5 },
      { key: 'falseStartPenalty', label: 'False start penalty', type: 'number', min: 0, max: 1000, step: 50, default: 250, unit: 'pts' },
    ],
  },
];

export function getGameMeta(id: string): GameMeta | undefined {
  return GAME_CATALOG.find((g) => g.id === id);
}

export function gamesInCollection(collection: CollectionId): GameMeta[] {
  return GAME_CATALOG.filter((g) => g.collection === collection);
}

export function defaultSettings(meta: GameMeta): GameSettings {
  const out: GameSettings = {};
  for (const f of meta.settings) out[f.key] = f.default;
  return out;
}

/** Coerce untrusted settings into a valid settings object for the given game. Unknown keys are dropped. */
export function sanitizeSettings(meta: GameMeta, input: unknown): GameSettings {
  const src = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>;
  const out: GameSettings = {};
  for (const f of meta.settings) {
    const v = src[f.key];
    if (f.type === 'number') {
      const n = typeof v === 'number' ? v : Number(v);
      if (!Number.isFinite(n)) out[f.key] = f.default;
      else {
        const step = f.step ?? 1;
        const snapped = Math.round((n - f.min) / step) * step + f.min;
        out[f.key] = Math.min(f.max, Math.max(f.min, snapped));
      }
    } else if (f.type === 'select') {
      out[f.key] = f.options.some((o) => o.value === v) ? (v as string) : f.default;
    } else {
      out[f.key] = typeof v === 'boolean' ? v : f.default;
    }
  }
  return out;
}
