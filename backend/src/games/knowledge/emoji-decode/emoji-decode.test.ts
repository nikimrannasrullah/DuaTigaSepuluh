import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flush, makeRoom, startGame } from '../../../../test/helpers.js';
import { EMOJI_PUZZLES } from './puzzles.js';
import { REVEAL_MS, buildPuzzle, checkGuess } from './index.js';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

const answerOf = (id: string) => id.slice(id.indexOf(':') + 1);

describe('Emoji Decode', () => {
  it('has a big pool with unique answers per category', () => {
    expect(EMOJI_PUZZLES.length).toBeGreaterThanOrEqual(250);
    const keys = EMOJI_PUZZLES.map((r) => `${r[0]}:${r[2]}`);
    expect(new Set(keys).size).toBe(keys.length);
    const p = buildPuzzle(['Movies', '🦁👑', 'The Lion King'], Math.random);
    expect(p.revealOrder).toHaveLength(11);
    expect(p.maxReveal).toBe(5);
  });

  it('matches typed answers loosely but not too loosely', () => {
    expect(checkGuess('lion king', 'The Lion King')).toBe('correct');
    expect(checkGuess('THE LION-KING!', 'The Lion King')).toBe('correct');
    expect(checkGuess('dont judge a book by its cover', 'Don’t judge a book by its cover')).toBe('correct');
    expect(checkGuess('galapagos islands', 'Galápagos Islands')).toBe('correct');
    expect(checkGuess('lion kin', 'The Lion King')).toBe('close');
    expect(checkGuess('Titanc', 'Titanic')).toBe('close');
    expect(checkGuess('Bagai anak ayam kehilangn ibu', 'Bagai anak ayam kehilangan ibu')).toBe('correct');
    expect(checkGuess('Jaws', 'Titanic')).toBe('wrong');
    expect(checkGuess('', 'Up')).toBe('wrong');
  });

  it('shows blanks, drops letters in as time runs out but never more than half, and hides the answer', async () => {
    const { room, transport } = makeRoom({ random: Math.random });
    room.join('A', 's0');
    await startGame(room, vi, 'emoji-decode', { rounds: 5, questionTime: 20 });
    const first = transport.last('host-socket', 'game:host');
    const answer = answerOf(first.puzzle.id);
    expect(first.puzzle.prompt).toMatch(/^Name the/);
    expect(first.puzzle.revealedLetters).toBe(0);
    expect(first.puzzle.hint.filter((c: string) => c === '_')).toHaveLength(first.puzzle.letters);
    const hostJson = JSON.stringify({ ...first, puzzle: { ...first.puzzle, id: '' } });
    expect(hostJson).not.toContain(`"answer"`);
    await vi.advanceTimersByTimeAsync(9000);
    expect(transport.last('host-socket', 'game:host').puzzle.revealedLetters).toBe(0);
    await vi.advanceTimersByTimeAsync(9500);
    const late = transport.last('host-socket', 'game:host');
    expect(late.phase).toBe('question');
    const max = Math.floor(late.puzzle.letters / 2);
    expect(late.puzzle.revealedLetters).toBe(max);
    const shown = late.puzzle.hint.filter((c: string, i: number) => c !== '_' && /[\p{L}\p{N}]/u.test(c));
    expect(shown).toHaveLength(max);
    late.puzzle.hint.forEach((c: string, i: number) => c !== '_' && expect(c).toBe([...answer][i]));
  });

  it('lets players keep guessing, scores the solvers, and never repeats in a room', async () => {
    const { room, transport } = makeRoom({ random: Math.random });
    const [a, b] = ['A', 'B'].map((n, i) => room.join(n, `s${i}`)).map((r) => (r.ok ? r.player : null)!);
    await startGame(room, vi, 'emoji-decode', { rounds: 5, questionTime: 20 });
    const seen: string[] = [];
    for (let round = 1; round <= 5; round++) {
      const host = transport.last('host-socket', 'game:host');
      expect(host.phase).toBe('question');
      seen.push(host.puzzle.id);
      const answer = answerOf(host.puzzle.id);
      room.handleInput(a.id, 'guess', { round, text: 'zzzz qqqq' });
      await flush();
      let pa = transport.last(a.socketId!, 'game:player');
      expect(pa.solved).toBe(false);
      expect(pa.myGuesses).toHaveLength(1);
      expect(pa.answer).toBeNull();
      room.handleInput(a.id, 'guess', { round, text: answer.toUpperCase() });
      await flush();
      pa = transport.last(a.socketId!, 'game:player');
      expect(pa.solved).toBe(true);
      expect(pa.answer).toBe(answer);
      expect(transport.last('host-socket', 'game:host').phase).toBe('question');
      room.handleInput(b.id, 'guess', { round, text: answer });
      await flush();
      const rev = transport.last('host-socket', 'game:host');
      expect(rev.phase).toBe('reveal');
      expect(rev.reveal.answer).toBe(answer);
      expect(rev.leaderboard).toHaveLength(2);
      const ra = rev.reveal.results.find((r: any) => r.playerId === a.id);
      expect(ra).toMatchObject({ correct: true, guesses: 2 });
      expect(ra.points).toBeGreaterThanOrEqual(500);
      await vi.advanceTimersByTimeAsync(REVEAL_MS + 10);
    }
    expect(room.status).toBe('GAME_FINISHED');
    room.restartGame();
    await vi.advanceTimersByTimeAsync(2100);
    await flush();
    for (let round = 1; round <= 5; round++) {
      seen.push(transport.last('host-socket', 'game:host').puzzle.id);
      room.handleHostAction('skip', null);
      room.handleHostAction('skip', null);
      await flush();
    }
    expect(new Set(seen).size).toBe(10);
  });
});
