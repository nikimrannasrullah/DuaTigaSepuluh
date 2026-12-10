import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flush, makeRoom, startGame } from '../../../../test/helpers.js';
import { DrawingBoard } from './drawing.js';
import { compareGuess, drawerScore, guesserScore, maskWord } from './scoring.js';
import { CHOOSE_MS, LEADERBOARD_MS, REVEAL_MS } from './index.js';
import { DRAWING_HINTS, DRAWING_WORDS } from '../../../database/content/index.js';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('Drawing validation', () => {
  it('accepts well-formed strokes and rejects bad ones', () => {
    const b = new DrawingBoard();
    expect(b.apply({ op: 'begin', id: 1, color: '#101225', size: 10, erase: false, x: 10, y: 20 })).toBeTruthy();
    expect(b.apply({ op: 'points', id: 1, pts: [11, 21, 12, 22] })).toBeTruthy();
    expect(b.apply({ op: 'points', id: 1, pts: [11] })).toBeNull(); // odd length
    expect(b.apply({ op: 'points', id: 1, pts: [5000, 1] })).toBeNull(); // out of range
    expect(b.apply({ op: 'points', id: 2, pts: [1, 1] })).toBeNull(); // not the open stroke
    expect(b.apply({ op: 'begin', id: 1, color: '#101225', size: 10, erase: false, x: 0, y: 0 })).toBeNull(); // id must increase
    expect(b.apply({ op: 'begin', id: 2, color: 'red; background:url(x)', size: 10, erase: false, x: 0, y: 0 })).toBeNull();
    expect(b.apply({ op: 'begin', id: 2, color: '#101225', size: 9999, erase: false, x: 0, y: 0 })).toBeNull();
    expect(b.apply({ op: 'points', id: 1, pts: new Array(400).fill(1) })).toBeNull(); // too many points in one op
    expect(b.strokes[0].pts).toEqual([10, 20, 11, 21, 12, 22]);
    expect(b.apply({ op: 'undo' })).toBeTruthy();
    expect(b.strokes).toHaveLength(0);
    expect(b.apply({ op: 'clear' })).toBeNull(); // nothing to clear
  });
});

describe('Draw & Guess scoring and matching', () => {
  it('matches guesses forgivingly and flags close ones', () => {
    expect(compareGuess('Rainbow', 'rainbow')).toBe('correct');
    expect(compareGuess('  ice-cream ', 'ice cream')).toBe('correct');
    expect(compareGuess('icecream', 'ice cream')).toBe('correct');
    expect(compareGuess('rainbo', 'rainbow')).toBe('close');
    expect(compareGuess('cat', 'dog')).toBe('wrong');
  });
  it('masks words keeping spaces', () => {
    expect(maskWord('ice cream', new Set([0]))).toEqual(['i', '_', '_', ' ', '_', '_', '_', '_', '_']);
  });
  it('scores guessers by speed and the drawer by success', () => {
    expect(guesserScore(80000, 80000, true)).toBe(1100);
    expect(guesserScore(0, 80000, false)).toBe(300);
    expect(drawerScore(0, 4)).toBe(0);
    expect(drawerScore(2, 4)).toBe(500);
    expect(drawerScore(4, 4)).toBe(800);
  });
});

describe('Draw & Guess game flow', () => {
  it('gives only the drawer the word, streams strokes, scores guesses and rotates the drawer', async () => {
    const { room, transport } = makeRoom();
    const players = ['A', 'B', 'C'].map((n, i) => room.join(n, `s${i}`)).map((r) => (r.ok ? r.player : null)!);
    await startGame(room, vi, 'draw-and-guess', { turns: 3, drawTime: 60, hints: true });

    let host = transport.last('host-socket', 'game:host');
    expect(host.phase).toBe('choosing');
    const drawer = players.find((p) => p.id === host.drawerId)!;
    const guessers = players.filter((p) => p !== drawer);
    expect(transport.last(drawer.socketId!, 'game:player').choices).toHaveLength(3);
    expect(transport.last(guessers[0].socketId!, 'game:player').choices).toBeNull();

    room.handleInput(drawer.id, 'choose', { index: 1 });
    await flush();
    host = transport.last('host-socket', 'game:host');
    expect(host.phase).toBe('drawing');
    expect(host.word).toBeNull(); // host screen never shows the word while drawing
    const word = transport.last(drawer.socketId!, 'game:player').word;
    expect(word).toBeTruthy();
    expect(transport.last(guessers[0].socketId!, 'game:player').word).toBeNull();
    // Guessers and the big screen get the subtle clue, never the word.
    expect(host.clue).toBe(`clue for ${word.length} letters`);
    expect(transport.last(guessers[0].socketId!, 'game:player').clue).toBe(host.clue);

    // Non-drawers cannot draw; drawer strokes are forwarded to host and guessers.
    room.handleInput(guessers[0].id, 'draw', { ops: [{ op: 'begin', id: 1, color: '#101225', size: 10, erase: false, x: 1, y: 1 }] });
    expect(transport.all('host-socket', 'game:event')).toHaveLength(0);
    room.handleInput(drawer.id, 'draw', { ops: [{ op: 'begin', id: 1, color: '#101225', size: 10, erase: false, x: 1, y: 1 }, { op: 'points', id: 1, pts: [2, 2, 3, 3] }] });
    const ev = transport.last('host-socket', 'game:event');
    expect(ev.type).toBe('draw:ops');
    expect(ev.payload.ops).toHaveLength(2);
    expect(transport.last(guessers[1].socketId!, 'game:event').type).toBe('draw:ops');
    expect(transport.all(drawer.socketId!, 'game:event')).toHaveLength(0);

    // Wrong guess: host learns only that a guess happened, not the text.
    room.handleInput(guessers[0].id, 'guess', { text: 'definitely-wrong' });
    await flush();
    const guessEvent = transport.all('host-socket', 'game:event').find((e: any) => e.type === 'draw:guess');
    expect(JSON.stringify(guessEvent)).not.toContain('definitely-wrong');
    expect(JSON.stringify(transport.last(drawer.socketId!, 'game:player'))).not.toContain('definitely-wrong');

    // Both guess correctly → turn ends early, everyone scores.
    room.handleInput(guessers[0].id, 'guess', { text: word });
    room.handleInput(guessers[1].id, 'guess', { text: word.toUpperCase() });
    await flush();
    host = transport.last('host-socket', 'game:host');
    expect(host.phase).toBe('reveal');
    expect(host.word).toBe(word);
    expect(host.correct).toHaveLength(2);
    expect(room.scores.get(guessers[0].id)).toBeGreaterThan(room.scores.get(guessers[1].id));
    expect(room.scores.get(drawer.id)).toBe(800);

    await vi.advanceTimersByTimeAsync(REVEAL_MS + LEADERBOARD_MS + 10);
    host = transport.last('host-socket', 'game:host');
    expect(host.turn).toBe(2);
    expect(host.drawerId).not.toBe(drawer.id);
    expect(host.drawingVersion).toBe(0);

    // Turn 2 drawer does not choose: a word is auto-picked; then time runs out.
    await vi.advanceTimersByTimeAsync(CHOOSE_MS + 10);
    expect(transport.last('host-socket', 'game:host').phase).toBe('drawing');
    await vi.advanceTimersByTimeAsync(60_000 + REVEAL_MS + LEADERBOARD_MS + 50);
    host = transport.last('host-socket', 'game:host');
    expect(host.turn).toBe(3);
    const drawers = new Set([drawer.id, ...transport.all('host-socket', 'game:host').map((v: any) => v.drawerId)]);
    expect(drawers.size).toBe(3); // each player drew once
  });
});

describe('Draw & Guess with two players', () => {
  it('starts with two players: one draws, the other guesses', async () => {
    const { room, transport } = makeRoom();
    const [a, b] = ['A', 'B'].map((n, i) => room.join(n, `s${i}`)).map((r) => (r.ok ? r.player : null)!);
    await startGame(room, vi, 'draw-and-guess', { turns: 2, drawTime: 30, hints: true });
    let host = transport.last('host-socket', 'game:host');
    const drawer = host.drawerId === a.id ? a : b;
    const guesser = drawer === a ? b : a;
    room.handleInput(drawer.id, 'choose', { index: 0 });
    await flush();
    const word = transport.last(drawer.socketId!, 'game:player').word;
    room.handleInput(guesser.id, 'guess', { text: word });
    await flush();
    host = transport.last('host-socket', 'game:host');
    expect(host.phase).toBe('reveal');
    expect(room.scores.get(guesser.id)).toBeGreaterThan(0);
    expect(room.scores.get(drawer.id)).toBeGreaterThan(0);
  });
  it('refuses to start with one player', () => {
    const { room } = makeRoom();
    room.join('Solo', 's0');
    room.selectGame('draw-and-guess', {});
    expect(room.startGame()).toMatchObject({ ok: false });
  });
});

describe('Built-in drawing clues', () => {
  it('has a clue for every word that does not give the word away', () => {
    const all = Object.values(DRAWING_WORDS).flat();
    for (const w of all) {
      const clue = DRAWING_HINTS[w];
      expect(clue, w).toBeTruthy();
      expect(clue.toLowerCase(), w).not.toContain(w.toLowerCase());
      for (const part of w.split(' ').filter((x) => x.length > 3)) expect(clue.toLowerCase(), w).not.toContain(part.toLowerCase());
    }
  });
});

describe('Draw & Guess options', () => {
  it('limited ink stops new lines after the limit, even after undo', async () => {
    const { room, transport } = makeRoom();
    const [a, b] = ['A', 'B'].map((n, i) => room.join(n, `s${i}`)).map((r) => (r.ok ? r.player : null)!);
    await startGame(room, vi, 'draw-and-guess', { turns: 2, drawTime: 30, limitedInk: 'always', clue: false });
    const drawer = transport.last('host-socket', 'game:host').drawerId === a.id ? a : b;
    room.handleInput(drawer.id, 'choose', { index: 0 });
    await flush();
    let host = transport.last('host-socket', 'game:host');
    expect(host.inkLimit).toBe(5);
    expect(host.clue).toBeNull(); // clue turned off
    for (let id = 1; id <= 5; id++) room.handleInput(drawer.id, 'draw', { ops: [{ op: 'begin', id, color: '#101225', size: 10, erase: false, x: 1, y: 1 }] });
    room.handleInput(drawer.id, 'draw', { ops: [{ op: 'undo' }] });
    const before = transport.all('host-socket', 'game:event').length;
    room.handleInput(drawer.id, 'draw', { ops: [{ op: 'begin', id: 6, color: '#101225', size: 10, erase: false, x: 1, y: 1 }] });
    expect(transport.all('host-socket', 'game:event').length).toBe(before); // rejected: no ink left
    await flush();
    host = transport.last('host-socket', 'game:host');
    expect(host.inkUsed).toBe(5);
  });

  it('has unlimited ink when the twist is off', async () => {
    const { room, transport } = makeRoom();
    ['A', 'B'].forEach((n, i) => room.join(n, `s${i}`));
    await startGame(room, vi, 'draw-and-guess', { turns: 2, drawTime: 30, limitedInk: 'off' });
    expect(transport.last('host-socket', 'game:host').inkLimit).toBeNull();
  });
});
