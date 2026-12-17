import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flush, makeRoom, startGame } from '../../../../test/helpers.js';
import { FOOL_POINTS, TRUTH_POINTS, tooCloseToTruth } from './index.js';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('Bluff It', () => {
  it('refuses fakes that give away the truth', () => {
    expect(tooCloseToTruth('Flamboyance', 'flamboyance')).toBe(true);
    expect(tooCloseToTruth('flamboyanse', 'flamboyance')).toBe(true);
    expect(tooCloseToTruth('a parade', 'flamboyance')).toBe(false);
  });

  it('scores finding the truth and fooling others', async () => {
    const { room, transport } = makeRoom();
    const [a, b, c] = ['A', 'B', 'C'].map((n, i) => (room.join(n, `s${i}`) as any).player);
    await startGame(room, vi, 'bluff-it', { rounds: 3, writeTime: 30, voteTime: 15 });
    const truth = () => transport.last('host-socket', 'game:host');
    room.handleInput(a.id, 'fake', { round: 1, text: 'Zorblax' });
    room.handleInput(b.id, 'fake', { round: 1, text: 'Quibbletoe' });
    room.handleInput(c.id, 'fake', { round: 1, text: 'zorblax!' }); // same as A: merged
    await flush();
    expect(truth().phase).toBe('pick');
    expect(truth().options).toHaveLength(3);
    const optsB = transport.last(b.socketId!, 'game:player').options as { id: string; text: string }[];
    const optsA = transport.last(a.socketId!, 'game:player').options as { id: string; text: string }[];
    expect(optsA.some((o) => o.text === 'Zorblax')).toBe(false); // can't pick own fake
    const zorb = optsB.find((o) => o.text === 'Zorblax')!;
    const quib = optsA.find((o) => o.text === 'Quibbletoe')!;
    const real = optsA.find((o) => o !== quib)!;
    room.handleInput(b.id, 'pick', { round: 1, id: zorb.id }); // fooled by A and C
    room.handleInput(a.id, 'pick', { round: 1, id: real.id }); // truth
    room.handleInput(c.id, 'pick', { round: 1, id: quib.id }); // fooled by B
    await flush();
    expect(truth().phase).toBe('reveal');
    expect(room.scores.get(a.id)).toBe(TRUTH_POINTS + FOOL_POINTS);
    expect(room.scores.get(b.id)).toBe(FOOL_POINTS);
    expect(room.scores.get(c.id)).toBe(FOOL_POINTS);
  });
});
