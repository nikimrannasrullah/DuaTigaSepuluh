import type { LeaderboardEntry } from '../room';

/** Shared shapes for Caption Battle and Story Chain: everyone writes, then everyone votes. */
export type WriteVotePhase = 'write' | 'vote' | 'reveal' | 'leaderboard' | 'story';

export interface WriteVoteEntry {
  /** Anonymous id for voting. */
  id: string;
  text: string;
}

export interface WriteVoteResult {
  id: string;
  text: string;
  authorId: string;
  authorName: string;
  authorColor: string;
  votes: number;
  points: number;
  winner: boolean;
}

interface BaseHost {
  phase: WriteVotePhase;
  round: number;
  totalRounds: number;
  deadline: number | null;
  writeTime: number;
  voteTime: number;
  submittedIds: string[];
  votedIds: string[];
  eligibleCount: number;
  /** Anonymous entries during voting (no authors). */
  entries: WriteVoteEntry[] | null;
  results: WriteVoteResult[] | null;
  leaderboard: LeaderboardEntry[];
  serverNow: number;
}

interface BasePlayer {
  phase: WriteVotePhase;
  round: number;
  totalRounds: number;
  deadline: number | null;
  mySubmission: string | null;
  /** Entries this player may vote for (never their own). */
  entries: WriteVoteEntry[] | null;
  myVote: string | null;
  result: { votes: number; points: number; winner: boolean } | null;
  score: number;
  rank: number | null;
  serverNow: number;
}

export interface CaptionScene {
  /** A short emoji scene that stands in for a picture. */
  emoji: string;
  /** The situation to caption. */
  scenario: string;
}

export interface CaptionBattleHostView extends BaseHost {
  game: 'caption-battle';
  scene: CaptionScene;
}
export interface CaptionBattlePlayerView extends BasePlayer {
  game: 'caption-battle';
  scene: CaptionScene;
}

export interface StoryChainHostView extends BaseHost {
  game: 'story-chain';
  title: string;
  /** The story so far: the starter plus every winning line. */
  story: { text: string; authorName: string | null; authorColor: string | null }[];
  isFinalLine: boolean;
}
export interface StoryChainPlayerView extends BasePlayer {
  game: 'story-chain';
  title: string;
  story: { text: string; authorName: string | null; authorColor: string | null }[];
  isFinalLine: boolean;
}

export const WRITE_LIMITS = { caption: 90, storyLine: 140 } as const;
