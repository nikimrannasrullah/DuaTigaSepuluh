import { expect } from 'vitest';
import type { RoomTransport } from '../src/rooms/room.js';
import { Room } from '../src/rooms/room.js';
import { buildRegistry } from '../src/game-engine/registry.js';
import type { ContentService, QuestionRecord } from '../src/services/content.js';

export interface Sent {
  target: string;
  event: string;
  data: any;
}

export class FakeTransport implements RoomTransport {
  sent: Sent[] = [];
  detached: string[] = [];
  toRoom(code: string, event: string, data: unknown) {
    this.sent.push({ target: `room:${code}`, event, data });
  }
  toSocket(id: string, event: string, data: unknown) {
    this.sent.push({ target: id, event, data });
  }
  detachSocket(id: string) {
    this.detached.push(id);
  }
  last(target: string, event: string): any {
    for (let i = this.sent.length - 1; i >= 0; i--) if (this.sent[i].target === target && this.sent[i].event === event) return this.sent[i].data;
    return undefined;
  }
  all(target: string, event: string): any[] {
    return this.sent.filter((s) => s.target === target && s.event === event).map((s) => s.data);
  }
}

export const SAMPLE_QUESTIONS: QuestionRecord[] = [
  { id: '1', type: 'multiple_choice', text: 'Largest ocean?', category: 'Geography', difficulty: 'easy', choices: ['Atlantic', 'Pacific', 'Indian', 'Arctic'], answer: 1 },
  { id: '2', type: 'true_false', text: 'Water is wet.', category: 'Science', difficulty: 'easy', answer: true },
  { id: '3', type: 'numeric', text: 'Bones in adult body?', category: 'Science', difficulty: 'medium', answer: 206, tolerance: 0, unit: 'bones' },
  { id: '4', type: 'text', text: 'Capital of Japan?', category: 'Geography', difficulty: 'easy', answer: ['Tokyo'] },
];

export const ESTIMATES: QuestionRecord[] = [
  { id: 'e1', type: 'numeric', text: 'Bones in adult body?', category: 'Science', difficulty: 'medium', answer: 206, tolerance: 0, unit: 'bones' },
  { id: 'e2', type: 'numeric', text: 'Height of Everest (m)?', category: 'Geography', difficulty: 'medium', answer: 8849, tolerance: 0, unit: 'm' },
  { id: 'e3', type: 'numeric', text: 'Marathon length (km)?', category: 'Sports', difficulty: 'medium', answer: 42.2, tolerance: 0, unit: 'km' },
];

export class StaticContent implements ContentService {
  constructor(private questions = SAMPLE_QUESTIONS, private words = ['cat', 'rainbow', 'guitar', 'rocket', 'banana', 'house']) {}
  async getQuestions(q: { count: number; game?: string }) {
    if (q.game === 'closest-wins') return ESTIMATES.slice(0, q.count);
    return this.questions.slice(0, q.count);
  }
  async getDrawingWords(q: { count: number }) {
    return this.words.slice(0, q.count).map((word) => ({ word, hint: `clue for ${word.length} letters` }));
  }
  async getCaptionScenes(count: number) {
    return [
      { emoji: '🐈💼', scenario: 'A cat at work.' },
      { emoji: '🦖🛒', scenario: 'A dinosaur shopping.' },
      { emoji: '🐧🏖️', scenario: 'A penguin on holiday.' },
    ].slice(0, count);
  }
  async getStoryStarter() {
    return 'Once upon a time, a test began.';
  }
}

export function makeRoom(opts: { maxPlayers?: number; random?: () => number; content?: ContentService } = {}) {
  const transport = new FakeTransport();
  const room = new Room('ABCD', {
    transport,
    content: opts.content ?? new StaticContent(),
    games: buildRegistry(),
    maxPlayers: opts.maxPlayers ?? 30,
    hostGraceMs: 60_000,
    introMs: 1000,
    countdownMs: 1000,
    random: opts.random ?? (() => 0.5),
  });
  room.attachHost('host-socket');
  return { room, transport };
}

/** Let queued microtasks (batched syncs, async game start) run. */
export async function flush() {
  for (let i = 0; i < 5; i++) await Promise.resolve();
}

/** Start a game and advance through intro + countdown. Requires fake timers. */
export async function startGame(room: Room, vi: { advanceTimersByTimeAsync: (ms: number) => Promise<unknown> }, gameId: any, settings: object = {}) {
  expect(room.selectGame(gameId, settings)).toEqual({ ok: true });
  expect(room.startGame()).toEqual({ ok: true });
  await vi.advanceTimersByTimeAsync(1001);
  await vi.advanceTimersByTimeAsync(1001);
  await flush();
  expect(room.status).toBe('IN_GAME');
}
