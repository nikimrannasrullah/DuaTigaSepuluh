import type { LeaderboardEntry } from '../room';

export type FakeArtistPhase = 'draw' | 'vote' | 'guess' | 'reveal';

export interface FakeArtistSeat {
  playerId: string;
  nickname: string;
  color: string;
}

export interface FakeArtistReveal {
  word: string;
  fakerId: string;
  fakerName: string;
  fakerColor: string;
  /** The faker got the most votes (ties let the faker escape). */
  caught: boolean;
  fakerGuess: string | null;
  guessedWord: boolean;
  /** The faker left the room mid-round. */
  fakerLeft: boolean;
  votes: { playerId: string; votes: number }[];
  points: { playerId: string; points: number }[];
}

export interface FakeArtistHostView {
  game: 'fake-artist';
  phase: FakeArtistPhase;
  round: number;
  totalRounds: number;
  category: string;
  /** Drawing order; each seat draws one line per lap. */
  seats: FakeArtistSeat[];
  /** Whose line it is (draw phase). */
  turn: FakeArtistSeat | null;
  turnNumber: number;
  totalTurns: number;
  turnTime: number;
  voteTime: number;
  deadline: number | null;
  drawingVersion: number;
  votedIds: string[];
  reveal: FakeArtistReveal | null;
  leaderboard: LeaderboardEntry[];
  serverNow: number;
}

export interface FakeArtistPlayerView {
  game: 'fake-artist';
  phase: FakeArtistPhase;
  round: number;
  totalRounds: number;
  role: 'artist' | 'faker' | 'spectator';
  category: string;
  /** Null for the faker until the reveal. */
  word: string | null;
  seats: FakeArtistSeat[];
  turn: FakeArtistSeat | null;
  myTurn: boolean;
  /** This turn's line has been started (one line per turn). */
  lineStarted: boolean;
  myColor: string;
  turnNumber: number;
  totalTurns: number;
  deadline: number | null;
  drawingVersion: number;
  myVote: string | null;
  myGuess: string | null;
  reveal: FakeArtistReveal | null;
  myPoints: number;
  score: number;
  rank: number | null;
  serverNow: number;
}

export const FAKE_ARTIST_BRUSH = 10;
export const FAKE_GUESS_SECONDS = 25;
