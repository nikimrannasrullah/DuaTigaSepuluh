import type { LeaderboardEntry } from '../room';

export type MemoryRushPhase = 'memorise' | 'question' | 'reveal' | 'leaderboard';

/** One thing shown during the memorise phase. `symbol` is an emoji, `name` its plain-language label. */
export interface MemoryItem {
  symbol: string;
  name: string;
  /** Colour key from MEMORY_COLORS, used by colour questions. */
  color: string;
}

export const MEMORY_COLORS: Record<string, string> = {
  violet: '#8B5CF6',
  cyan: '#22D3EE',
  pink: '#F472B6',
  yellow: '#FACC15',
  green: '#22C55E',
  orange: '#FB923C',
};

export type MemoryChallengeKind = 'missing' | 'count' | 'order' | 'color';

export interface MemoryRushChallenge {
  kind: MemoryChallengeKind;
  /** Shown during memorise only. Sequence ('order') challenges show items in order. */
  items: MemoryItem[];
  question: string;
  choices: string[];
}

export interface MemoryRushReveal {
  correctIndex: number;
  distribution: number[];
  results: { playerId: string; nickname: string; color: string; correct: boolean; points: number }[];
}

export interface MemoryRushHostView {
  game: 'memory-rush';
  phase: MemoryRushPhase;
  round: number;
  totalRounds: number;
  kind: MemoryChallengeKind;
  /** Only present while memorising and after the reveal. */
  items: MemoryItem[] | null;
  /** Only present after memorising. */
  question: string | null;
  choices: string[] | null;
  memoriseTime: number;
  answerTime: number;
  deadline: number | null;
  answeredIds: string[];
  eligibleCount: number;
  reveal: MemoryRushReveal | null;
  leaderboard: LeaderboardEntry[];
  serverNow: number;
}

export interface MemoryRushPlayerView {
  game: 'memory-rush';
  phase: MemoryRushPhase;
  round: number;
  totalRounds: number;
  kind: MemoryChallengeKind;
  items: MemoryItem[] | null;
  question: string | null;
  choices: string[] | null;
  deadline: number | null;
  answered: boolean;
  myChoice: number | null;
  result: { correct: boolean; points: number; correctText: string } | null;
  score: number;
  rank: number | null;
  serverNow: number;
}
