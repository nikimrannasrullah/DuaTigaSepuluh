import {
  CLASH_COLOURS,
  CLASH_MAX_PER_SECOND,
  getGameMeta,
  type ClashCard,
  type ColourClashHostView,
  type ColourClashPhase,
  type ColourClashPlayerView,
  type ColourClashResult,
  type ColourClashRule,
} from '@dts/shared';
import type { GameContext, GameInstance, GameModule } from '../../../game-engine/types.js';
import { placeRank } from '../../../scoring/scoreboard.js';
import { shuffleWith } from '../../../services/fresh.js';

export const READY_MS = 4000;
export const RESULTS_MS = 5000;
export const LATE_GRACE_MS = 400;
export const CORRECT_POINTS = 20;
export const WRONG_PENALTY = 15;
const LIVE_SYNC_MS = 300;

/**
 * Mostly clashing cards (word and paint differ), with the odd matching one so nobody can answer on autopilot.
 * Every card also reshuffles the button layout, never repeating the previous card's layout, so nobody can tap by muscle memory.
 */
export function buildCards(count: number, random: () => number): ClashCard[] {
  const n = CLASH_COLOURS.length;
  const cards: ClashCard[] = [];
  for (let i = 0; i < count; i++) {
    const word = Math.floor(random() * n);
    const ink = random() < 0.2 ? word : (word + 1 + Math.floor(random() * (n - 1))) % n;
    const prev = cards[i - 1]?.order.join();
    let order = shuffleWith([...Array(n).keys()], random);
    for (let tries = 0; order.join() === prev && tries < 5; tries++) order = shuffleWith(order, random);
    cards.push({ word, ink, order });
  }
  return cards;
}

export function answerFor(card: ClashCard, rule: ColourClashRule): number {
  return rule === 'ink' ? card.ink : card.word;
}

export function clashPoints(correct: number, wrong: number, place: number): number {
  const net = Math.max(0, correct * CORRECT_POINTS - wrong * WRONG_PENALTY);
  return net + (net === 0 ? 0 : place === 1 ? 500 : place === 2 ? 300 : place === 3 ? 150 : 0);
}

interface Counter {
  progress: number;
  correct: number;
  wrong: number;
}

class ColourClash implements GameInstance {
  private round = 0;
  private readonly totalRounds: number;
  private readonly roundMs: number;
  private phase: ColourClashPhase = 'ready';
  private rule: ColourClashRule = 'ink';
  private cards: ClashCard[] = [];
  private deadline: number | null = null;
  private startedAt = 0;
  private counters = new Map<string, Counter>();
  private results: ColourClashResult[] | null = null;
  private timer: number | null = null;
  private ticker: number | null = null;
  private best: { id: string; correct: number } | null = null;

  constructor(private readonly ctx: GameContext) {
    this.totalRounds = Number(ctx.settings.rounds);
    this.roundMs = Number(ctx.settings.roundTime) * 1000;
  }

  start(): void {
    this.next();
  }

  private next(): void {
    this.round++;
    if (this.round > this.totalRounds) return this.finish();
    this.rule = this.round % 2 === 1 ? 'ink' : 'word';
    this.cards = buildCards(Math.ceil((this.roundMs / 1000) * CLASH_MAX_PER_SECOND) + 5, this.ctx.random);
    this.phase = 'ready';
    this.counters.clear();
    this.results = null;
    this.deadline = this.ctx.now() + READY_MS;
    this.timer = this.ctx.setTimer(READY_MS, () => this.go());
    this.ctx.sync();
  }

  private go(): void {
    this.phase = 'playing';
    this.startedAt = this.ctx.now();
    this.deadline = this.startedAt + this.roundMs;
    this.timer = this.ctx.setTimer(this.roundMs + LATE_GRACE_MS, () => this.close());
    this.tick();
    this.ctx.sync();
  }

  /** Live counts go out a few times a second rather than on every answer. */
  private tick(): void {
    this.ticker = this.ctx.setTimer(LIVE_SYNC_MS, () => {
      if (this.phase !== 'playing') return;
      this.ctx.sync();
      this.tick();
    });
  }

  handleInput(playerId: string, type: string, payload: unknown): void {
    if (type !== 'answer' || this.phase !== 'playing') return;
    const p = (payload ?? {}) as { round?: unknown; index?: unknown; choice?: unknown };
    if (p.round !== this.round) return;
    const now = this.ctx.now();
    if (now > this.deadline! + LATE_GRACE_MS) return;
    const c = this.counters.get(playerId) ?? { progress: 0, correct: 0, wrong: 0 };
    // Answers must come in order, one per card, and no faster than a human can manage.
    if (p.index !== c.progress || c.progress >= this.cards.length) return;
    if (typeof p.choice !== 'number' || !Number.isInteger(p.choice) || p.choice < 0 || p.choice >= CLASH_COLOURS.length) return;
    const allowed = Math.ceil(((Math.min(now, this.deadline!) - this.startedAt) / 1000) * CLASH_MAX_PER_SECOND) + 2;
    if (c.progress >= allowed) return;
    if (p.choice === answerFor(this.cards[c.progress], this.rule)) c.correct++;
    else c.wrong++;
    c.progress++;
    this.counters.set(playerId, c);
  }

  private close(): void {
    if (this.phase !== 'playing') return;
    this.ctx.clearTimer(this.ticker);
    const entries = this.ctx.players().map((pl) => {
      const c = this.counters.get(pl.id) ?? { progress: 0, correct: 0, wrong: 0 };
      return { pl, c, net: c.correct * CORRECT_POINTS - c.wrong * WRONG_PENALTY };
    });
    this.results = placeRank(entries, (e) => -e.net).map(({ item, place }) => {
      const points = clashPoints(item.c.correct, item.c.wrong, place);
      this.ctx.scores.award(item.pl.id, points);
      if (!this.best || item.c.correct > this.best.correct) this.best = { id: item.pl.id, correct: item.c.correct };
      return { playerId: item.pl.id, nickname: item.pl.nickname, color: item.pl.color, correct: item.c.correct, wrong: item.c.wrong, place, points };
    });
    this.phase = 'results';
    this.deadline = null;
    this.ctx.sync();
    // Straight on to the next round; the leaderboard is only shown once the game ends.
    this.timer = this.ctx.setTimer(RESULTS_MS, () => this.advance());
  }

  private advance(): void {
    this.ctx.scores.commitRound();
    this.next();
  }

  handleHostAction(type: string): void {
    if (type !== 'skip') return;
    this.ctx.clearTimer(this.timer);
    if (this.phase === 'ready') this.go();
    else if (this.phase === 'playing') this.close();
    else this.advance();
  }

  private finish(): void {
    const name = this.best ? this.ctx.player(this.best.id)?.nickname : null;
    this.ctx.finish(this.best && name && this.best.correct > 0 ? [`Unshakeable: ${name} (${this.best.correct} right in one round)`] : []);
  }

  hostView(): ColourClashHostView {
    const live = this.ctx
      .players()
      .map((pl) => {
        const c = this.counters.get(pl.id);
        return { playerId: pl.id, nickname: pl.nickname, color: pl.color, correct: c?.correct ?? 0, wrong: c?.wrong ?? 0 };
      })
      .sort((a, b) => b.correct * CORRECT_POINTS - b.wrong * WRONG_PENALTY - (a.correct * CORRECT_POINTS - a.wrong * WRONG_PENALTY));
    return {
      game: 'colour-clash',
      phase: this.phase,
      round: this.round,
      totalRounds: this.totalRounds,
      rule: this.rule,
      roundTime: this.roundMs / 1000,
      deadline: this.deadline,
      sample: this.cards[0] ?? { word: 0, ink: 1, order: [0, 1, 2, 3] },
      live,
      results: this.results,
      leaderboard: this.ctx.scores.leaderboard(),
      serverNow: this.ctx.now(),
    };
  }

  playerView(playerId: string): ColourClashPlayerView {
    const c = this.counters.get(playerId);
    const mine = this.results?.find((r) => r.playerId === playerId);
    return {
      game: 'colour-clash',
      phase: this.phase,
      round: this.round,
      totalRounds: this.totalRounds,
      rule: this.rule,
      deadline: this.deadline,
      cards: this.phase === 'playing' ? this.cards : null,
      progress: c?.progress ?? 0,
      correct: c?.correct ?? 0,
      wrong: c?.wrong ?? 0,
      result: mine ? { correct: mine.correct, wrong: mine.wrong, place: mine.place, points: mine.points } : null,
      score: this.ctx.scores.get(playerId),
      rank: this.ctx.scores.rankOf(playerId),
      serverNow: this.ctx.now(),
    };
  }

  dispose(): void {
    this.ctx.clearTimer(this.timer);
    this.ctx.clearTimer(this.ticker);
  }
}

export const colourClash: GameModule = {
  meta: getGameMeta('colour-clash')!,
  inputRateLimit: { perSecond: 8, burst: 12 },
  create: (ctx) => new ColourClash(ctx),
};
