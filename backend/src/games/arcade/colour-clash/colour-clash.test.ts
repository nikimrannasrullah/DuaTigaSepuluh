import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flush, makeRoom, startGame } from '../../../../test/helpers.js';
import { READY_MS, answerFor, buildCards } from './index.js';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('Colour Clash', () => {
  it('builds mostly clashing cards', () => {
    let x = 3;
    const random = () => ((x = (x * 9301 + 49297) % 233280) / 233280);
    const cards = buildCards(200, random);
    const clashing = cards.filter((c) => c.word !== c.ink).length;
    expect(clashing).toBeGreaterThan(130);
  });

  it('reshuffles the button layout on every card, never the same twice in a row', () => {
    const cards = buildCards(200, Math.random);
    for (const c of cards) expect([...c.order].sort()).toEqual([0, 1, 2, 3]);
    for (let i = 1; i < cards.length; i++) expect(cards[i].order.join()).not.toBe(cards[i - 1].order.join());
    expect(new Set(cards.map((c) => c.order.join())).size).toBeGreaterThan(10);
  });

  it('counts right and wrong answers in order and caps the rate', async () => {
    const { room, transport } = makeRoom();
    const [a, b] = ['A', 'B'].map((n, i) => (room.join(n, `s${i}`) as any).player);
    await startGame(room, vi, 'colour-clash', { rounds: 2, roundTime: 15 });
    await vi.advanceTimersByTimeAsync(READY_MS + 5);
    const view = transport.last(a.socketId!, 'game:player');
    expect(view.phase).toBe('playing');
    expect(view.rule).toBe('ink');
    await vi.advanceTimersByTimeAsync(2000);
    const cards = view.cards;
    for (let i = 0; i < 5; i++) room.handleInput(a.id, 'answer', { round: 1, index: i, choice: answerFor(cards[i], 'ink') });
    room.handleInput(a.id, 'answer', { round: 1, index: 9, choice: 0 }); // out of order: ignored
    room.handleInput(b.id, 'answer', { round: 1, index: 0, choice: (answerFor(cards[0], 'ink') + 1) % 4 });
    // Way more answers than humanly possible in 2 s are cut off.
    for (let i = 1; i < 60; i++) room.handleInput(b.id, 'answer', { round: 1, index: i, choice: answerFor(cards[i], 'ink') });
    await vi.advanceTimersByTimeAsync(15000);
    await flush();
    const host = transport.last('host-socket', 'game:host');
    expect(host.phase).toBe('results');
    const ra = host.results.find((r: any) => r.playerId === a.id);
    const rb = host.results.find((r: any) => r.playerId === b.id);
    expect(ra).toMatchObject({ correct: 5, wrong: 0 });
    expect(rb.wrong).toBe(1);
    expect(rb.correct + rb.wrong).toBeLessThanOrEqual(15);
  });
});
