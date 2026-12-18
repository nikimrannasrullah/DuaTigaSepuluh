import type { LeaderboardEntry } from '../room';

/** Colour Clash: colour words painted in clashing colours. Tap the ink, or the word, depending on the round. */
export type ColourClashPhase = 'ready' | 'playing' | 'results';
/** ink: tap the colour the word is painted in. word: tap the colour the word names. */
export type ColourClashRule = 'ink' | 'word';

export const CLASH_COLOURS = [
  { key: 'red', label: 'RED', hex: '#EF4444' },
  { key: 'blue', label: 'BLUE', hex: '#3B82F6' },
  { key: 'green', label: 'GREEN', hex: '#22C55E' },
  { key: 'yellow', label: 'YELLOW', hex: '#FACC15' },
] as const;

/** One card: `word` and `ink` are indexes into CLASH_COLOURS. */
export interface ClashCard {
  word: number;
  ink: number;
  /** Button layout for this card: CLASH_COLOURS indexes in screen order, reshuffled every card. */
  order: number[];
}

/** Fastest answer rate the server accepts. */
export const CLASH_MAX_PER_SECOND = 6;

export interface ColourClashResult {
  playerId: string;
  nickname: string;
  color: string;
  correct: number;
  wrong: number;
  place: number;
  points: number;
}

export interface ColourClashHostView {
  game: 'colour-clash';
  phase: ColourClashPhase;
  round: number;
  totalRounds: number;
  rule: ColourClashRule;
  roundTime: number;
  deadline: number | null;
  /** A sample card for the big screen to show the rule. */
  sample: ClashCard;
  live: { playerId: string; nickname: string; color: string; correct: number; wrong: number }[];
  results: ColourClashResult[] | null;
  /** Running totals, shown next to each reveal. */
  leaderboard: LeaderboardEntry[];
  serverNow: number;
}

export interface ColourClashPlayerView {
  game: 'colour-clash';
  phase: ColourClashPhase;
  round: number;
  totalRounds: number;
  rule: ColourClashRule;
  deadline: number | null;
  /** The round's cards, the same for everyone. Only sent while playing. */
  cards: ClashCard[] | null;
  /** How many cards the server has counted for this player (the next card index). */
  progress: number;
  correct: number;
  wrong: number;
  result: { correct: number; wrong: number; place: number; points: number } | null;
  score: number;
  rank: number | null;
  serverNow: number;
}
