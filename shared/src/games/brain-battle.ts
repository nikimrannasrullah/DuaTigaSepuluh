import type { LeaderboardEntry } from '../room';

export type QuestionType = 'multiple_choice' | 'true_false' | 'numeric' | 'text';
export type Difficulty = 'easy' | 'medium' | 'hard';

/** The part of a question that is safe to show before the reveal. Never contains the answer. */
export interface PublicQuestion {
  id: string;
  type: QuestionType;
  text: string;
  category: string;
  difficulty: Difficulty;
  choices?: string[];
  unit?: string;
}

export type BrainBattlePhase = 'question' | 'reveal' | 'leaderboard';

export interface BrainBattleReveal {
  correctText: string;
  correctIndex?: number;
  explanation?: string;
  /** For choice questions: number of players who picked each choice. */
  distribution?: number[];
  results: { playerId: string; nickname: string; color: string; answerText: string | null; correct: boolean; points: number; timeMs: number | null }[];
}

export interface BrainBattleHostView {
  game: 'brain-battle';
  phase: BrainBattlePhase;
  round: number;
  totalRounds: number;
  question: PublicQuestion;
  questionTime: number;
  deadline: number | null;
  answeredIds: string[];
  eligibleCount: number;
  reveal: BrainBattleReveal | null;
  leaderboard: LeaderboardEntry[];
  serverNow: number;
}

export interface BrainBattlePlayerView {
  game: 'brain-battle';
  phase: BrainBattlePhase;
  round: number;
  totalRounds: number;
  question: PublicQuestion;
  deadline: number | null;
  answered: boolean;
  myAnswerText: string | null;
  result: { correct: boolean; points: number; correctText: string } | null;
  score: number;
  rank: number | null;
  serverNow: number;
}

export type BrainBattleInput = { type: 'answer'; round: number; choice?: number; value?: string };
