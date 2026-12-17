import type { LeaderboardEntry } from '../room';

/** Drawing coordinates are integers in a 0..DRAW_SCALE space, independent of screen size. */
export const DRAW_SCALE = 1000;
export const DRAW_COLORS = [
  '#101225', '#F8FAFC', '#F87171', '#FB923C', '#FACC15', '#22C55E', '#22D3EE', '#3B82F6', '#8B5CF6', '#F472B6', '#92400E', '#94A3B8',
];
export const BRUSH_SIZES = [4, 10, 20, 40];
/** Lines the artist may draw on a limited-ink turn. Undo and clear do not refund ink. */
export const INK_LIMIT_STROKES = 5;
/** Chance that a turn is a limited-ink turn when the setting is "Some turns". */
export const INK_TURN_CHANCE = 0.35;

export const DRAW_LIMITS = {
  maxPointsPerOp: 120,
  maxStrokes: 600,
  maxTotalPoints: 40000,
  maxOpsPerSecond: 60,
} as const;

export interface Stroke {
  id: number;
  color: string;
  size: number;
  erase: boolean;
  /** Flat [x0, y0, x1, y1, ...] in DRAW_SCALE space. */
  pts: number[];
}

export type DrawOp =
  | { op: 'begin'; id: number; color: string; size: number; erase: boolean; x: number; y: number }
  | { op: 'points'; id: number; pts: number[] }
  | { op: 'undo' }
  | { op: 'clear' };

export type DrawGuessPhase = 'choosing' | 'drawing' | 'reveal' | 'leaderboard';

export interface DrawGuessCorrect {
  playerId: string;
  nickname: string;
  color: string;
  points: number;
}

export interface DrawGuessHostView {
  game: 'draw-and-guess';
  phase: DrawGuessPhase;
  turn: number;
  totalTurns: number;
  drawerId: string;
  drawerName: string;
  drawerColor: string;
  /** Masked word, e.g. ["_", "_", " ", "a", "_"]. */
  hint: string[];
  /** Subtle clue about the word (null before a word is chosen or when hints are off). */
  clue: string | null;
  /** Limited ink: lines allowed this turn (null = unlimited) and lines used so far. */
  inkLimit: number | null;
  inkUsed: number;
  deadline: number | null;
  drawTime: number;
  /** Increments with every applied drawing batch. If a client's copy differs it asks for a full resync. */
  drawingVersion: number;
  correct: DrawGuessCorrect[];
  guessCount: number;
  guesserCount: number;
  /** Only present in the reveal phase. */
  word: string | null;
  drawerPoints: number;
  leaderboard: LeaderboardEntry[];
  serverNow: number;
}

export interface DrawGuessPlayerView {
  game: 'draw-and-guess';
  phase: DrawGuessPhase;
  turn: number;
  totalTurns: number;
  role: 'drawer' | 'guesser' | 'spectator';
  drawerName: string;
  /** Drawer only, during choosing. */
  choices: string[] | null;
  /** Drawer during drawing, everyone in reveal. */
  word: string | null;
  hint: string[];
  clue: string | null;
  inkLimit: number | null;
  inkUsed: number;
  deadline: number | null;
  /** Guessers mirror the drawing on their phone (for remote play); see drawingVersion on the host view. */
  drawingVersion: number;
  guessed: boolean;
  myGuesses: { text: string; close: boolean }[];
  myPoints: number;
  score: number;
  rank: number | null;
  serverNow: number;
}

/** Ephemeral events: 'draw:ops' carries DrawOpsEvent, 'draw:full' carries DrawFullEvent. */
export interface DrawOpsEvent {
  ops: DrawOp[];
  version: number;
}
export interface DrawFullEvent {
  strokes: Stroke[];
  version: number;
}

/** Inputs (game:input type → payload): choose {index}, draw {ops}, guess {text}, resync {}. */
export type DrawGuessInputType = 'choose' | 'draw' | 'guess' | 'resync';
