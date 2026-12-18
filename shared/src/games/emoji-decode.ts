import type { LeaderboardEntry } from '../room';

export type EmojiDecodePhase = 'question' | 'reveal';

export interface EmojiPuzzlePublic {
  id: string;
  emojis: string;
  category: string;
  /** What to name, e.g. "Name the movie". */
  prompt: string;
  /**
   * The answer with every letter and digit hidden as "_". Spaces and punctuation show.
   * As time runs out the server fills in letters one by one, up to half of them.
   */
  hint: string[];
  /** Letters and digits in the answer. */
  letters: number;
  /** How many of them the hint shows right now. */
  revealedLetters: number;
}

export interface EmojiDecodeGuess {
  text: string;
  close: boolean;
}

export interface EmojiDecodeResult {
  playerId: string;
  nickname: string;
  color: string;
  correct: boolean;
  points: number;
  guesses: number;
}

export interface EmojiDecodeReveal {
  answer: string;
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
  /** Players who have cracked it this round. */
  solvedIds: string[];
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
  solved: boolean;
  /** Points for this puzzle once solved. */
  myPoints: number;
  myGuesses: EmojiDecodeGuess[];
  /** The answer, sent once the player has solved it or the round is over. */
  answer: string | null;
  result: { correct: boolean; points: number } | null;
  score: number;
  rank: number | null;
  serverNow: number;
}
