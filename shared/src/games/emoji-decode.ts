import type { LeaderboardEntry } from '../room';

export type EmojiDecodePhase = 'question' | 'reveal';

export interface EmojiPuzzlePublic {
  id: string;
  emojis: string;
  category: string;
  choices: string[];
}

export interface EmojiDecodeResult {
  playerId: string;
  nickname: string;
  color: string;
  choice: number | null;
  correct: boolean;
  points: number;
}

export interface EmojiDecodeReveal {
  correctIndex: number;
  /** Players per choice. */
  distribution: number[];
  results: EmojiDecodeResult[];
}

export interface EmojiDecodeHostView {
  game: 'emoji-decode';
  phase: EmojiDecodePhase;
  round: number;
  totalRounds: number;
  puzzle: EmojiPuzzlePublic;
  questionTime: number;
  deadline: number | null;
  answeredIds: string[];
  eligibleCount: number;
  reveal: EmojiDecodeReveal | null;
  /** Shown next to the answer on the reveal screen. */
  leaderboard: LeaderboardEntry[];
  serverNow: number;
}

export interface EmojiDecodePlayerView {
  game: 'emoji-decode';
  phase: EmojiDecodePhase;
  round: number;
  totalRounds: number;
  puzzle: EmojiPuzzlePublic;
  deadline: number | null;
  myChoice: number | null;
  result: { correct: boolean; points: number; correctIndex: number } | null;
  score: number;
  rank: number | null;
  serverNow: number;
}
