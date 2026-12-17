import { getGameMeta, type RankItHostView, type RankItPhase, type RankItPlayerView, type RankItReveal } from '@dts/shared';
import type { GameContext, GameInstance, GameModule } from '../../../game-engine/types.js';
import { drawFresh, shuffle } from '../../common/random.js';
import { RANK_SETS, type RankSet } from './sets.js';

export const REVEAL_MS = 7000;
export const POINTS_PER_PLACE = 150;
export const PERFECT_BONUS = 100;
export const SPEED_BONUS = 300;

interface Round {
  prompt: string;
  ends: [string, string];
  items: string[];
  values: string[];
  /** Item indexes in the correct order. */
  order: number[];
}

/** Shuffle the items for display (never already in the right order) and remember the correct order. */
export function buildRound(set: RankSet, random: () => number): Round {
  let shown = shuffle(set.items, random);
  for (let tries = 0; tries < 10 && shown.every((it, i) => it === set.items[i]); tries++) shown = shuffle(set.items, random);
  if (shown.every((it, i) => it === set.items[i])) shown = [...shown.slice(1), shown[0]];
  return {
    prompt: set.prompt,
    ends: set.ends,
    items: shown.map((i) => i.label),
    values: shown.map((i) => i.value),
    order: set.items.map((it) => shown.indexOf(it)),
  };
}

/** Points for one submitted order: every item in the right place scores, a perfect order earns a speed bonus. */
export function rankPoints(submitted: number[], correct: number[], remainingMs: number, totalMs: number) {
  const correctPlaces = submitted.filter((v, i) => v === correct[i]).length;
  const perfect = correctPlaces === correct.length;
  const ratio = totalMs > 0 ? Math.min(1, Math.max(0, remainingMs / totalMs)) : 0;
  const points = correctPlaces * POINTS_PER_PLACE + (perfect ? PERFECT_BONUS + Math.round(SPEED_BONUS * ratio) : 0);
  return { correctPlaces, perfect, points };
}

function isPermutation(v: unknown, n: number): v is number[] {
  if (!Array.isArray(v) || v.length !== n) return false;
  const seen = new Set<number>();
  for (const x of v) {
    if (typeof x !== 'number' || !Number.isInteger(x) || x < 0 || x >= n || seen.has(x)) return false;
    seen.add(x);
  }
  return true;
}

class RankIt implements GameInstance {
  private round = 0;
  private readonly totalRounds: number;
  private readonly answerMs: number;
  private readonly rounds: Round[];
  private phase: RankItPhase = 'question';
  private deadline: number | null = null;
  private answers = new Map<string, { order: number[]; correctPlaces: number; perfect: boolean; points: number }>();
  private eligible = new Set<string>();
  private reveal: RankItReveal | null = null;
  private timer: number | null = null;
  private perfects = new Map<string, number>();

  constructor(private readonly ctx: GameContext) {
    this.totalRounds = Number(ctx.settings.rounds);
    this.answerMs = Number(ctx.settings.questionTime) * 1000;
    this.rounds = drawFresh(RANK_SETS, this.totalRounds, ctx.random, ctx.roomCode, 'rank-it').map((s) => buildRound(s, ctx.random));
  }

  private get current(): Round | undefined {
    return this.rounds[this.round - 1];
  }

  start(): void {
    this.next();
  }

  private next(): void {
    this.round++;
    if (this.round > this.totalRounds) return this.finish();
    this.phase = 'question';
    this.answers.clear();
    this.reveal = null;
    this.eligible = new Set(this.ctx.connectedPlayers().map((p) => p.id));
    this.deadline = this.ctx.now() + this.answerMs;
    this.timer = this.ctx.setTimer(this.answerMs, () => this.close());
    this.ctx.sync();
  }

  handleInput(playerId: string, type: string, payload: unknown): void {
    if (type !== 'order' || this.phase !== 'question' || !this.current) return;
    const p = (payload ?? {}) as { round?: unknown; order?: unknown };
    if (p.round !== this.round || this.answers.has(playerId)) return;
    if (!isPermutation(p.order, this.current.items.length)) return;
    const now = this.ctx.now();
    if (this.deadline === null || now > this.deadline) return;
    this.eligible.add(playerId);
    this.answers.set(playerId, { order: [...p.order], ...rankPoints(p.order, this.current.order, this.deadline - now, this.answerMs) });
    this.ctx.sync();
    if (this.allIn()) this.close();
  }

  private allIn(): boolean {
    const waiting = [...this.eligible].filter((id) => this.ctx.player(id)?.connected && !this.answers.has(id));
    return waiting.length === 0 && this.answers.size > 0;
  }

  private close(): void {
    if (this.phase !== 'question' || !this.current) return;
    this.ctx.clearTimer(this.timer);
    const results: RankItReveal['results'] = [];
    for (const player of this.ctx.players()) {
      const a = this.answers.get(player.id);
      if (!a && !this.eligible.has(player.id)) continue;
      if (a) {
        this.ctx.scores.award(player.id, a.points);
        if (a.perfect) this.perfects.set(player.id, (this.perfects.get(player.id) ?? 0) + 1);
      }
      results.push({ playerId: player.id, nickname: player.nickname, color: player.color, correctPlaces: a?.correctPlaces ?? 0, perfect: !!a?.perfect, points: a?.points ?? 0 });
    }
    results.sort((a, b) => b.points - a.points);
    this.reveal = { order: this.current.order, values: this.current.values, results };
    this.phase = 'reveal';
    this.deadline = null;
    this.ctx.sync();
    // Straight on to the next round; the leaderboard is only shown once the game ends.
    this.timer = this.ctx.setTimer(REVEAL_MS, () => this.advance());
  }

  private advance(): void {
    this.ctx.scores.commitRound();
    this.next();
  }

  handleHostAction(type: string): void {
    if (type !== 'skip') return;
    this.ctx.clearTimer(this.timer);
    if (this.phase === 'question') this.close();
    else this.advance();
  }

  onPlayerConnectionChanged(): void {
    if (this.phase === 'question' && this.allIn()) this.close();
  }

  onPlayerRemoved(playerId: string): void {
    this.eligible.delete(playerId);
    this.answers.delete(playerId);
    if (this.phase === 'question' && this.allIn()) this.close();
  }

  private finish(): void {
    const best = [...this.perfects.entries()].sort((a, b) => b[1] - a[1])[0];
    const name = best ? this.ctx.player(best[0])?.nickname : null;
    this.ctx.finish(best && name ? [`Master sorter: ${name} (${best[1]} perfect order${best[1] === 1 ? '' : 's'})`] : []);
  }

  hostView(): RankItHostView {
    const c = this.current;
    return {
      game: 'rank-it',
      phase: this.phase,
      round: this.round,
      totalRounds: this.totalRounds,
      prompt: c?.prompt ?? '',
      ends: c?.ends ?? ['', ''],
      items: c?.items ?? [],
      questionTime: this.answerMs / 1000,
      deadline: this.deadline,
      answeredIds: [...this.answers.keys()],
      eligibleCount: [...this.eligible].filter((id) => this.ctx.player(id)?.connected || this.answers.has(id)).length,
      reveal: this.phase === 'reveal' ? this.reveal : null,
      leaderboard: this.ctx.scores.leaderboard(),
      serverNow: this.ctx.now(),
    };
  }

  playerView(playerId: string): RankItPlayerView {
    const c = this.current;
    const a = this.answers.get(playerId);
    return {
      game: 'rank-it',
      phase: this.phase,
      round: this.round,
      totalRounds: this.totalRounds,
      prompt: c?.prompt ?? '',
      ends: c?.ends ?? ['', ''],
      items: c?.items ?? [],
      deadline: this.deadline,
      myOrder: a?.order ?? null,
      result:
        this.phase === 'reveal' && c
          ? { correctPlaces: a?.correctPlaces ?? 0, perfect: !!a?.perfect, points: a?.points ?? 0, order: c.order, values: c.values }
          : null,
      score: this.ctx.scores.get(playerId),
      rank: this.ctx.scores.rankOf(playerId),
      serverNow: this.ctx.now(),
    };
  }

  dispose(): void {
    this.ctx.clearTimer(this.timer);
  }
}

export const rankIt: GameModule = {
  meta: getGameMeta('rank-it')!,
  inputRateLimit: { perSecond: 3, burst: 6 },
  create: (ctx) => new RankIt(ctx),
};
