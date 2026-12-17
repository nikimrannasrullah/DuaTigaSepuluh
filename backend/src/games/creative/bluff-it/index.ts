import {
  BLUFF_MAX_LENGTH,
  cleanText,
  getGameMeta,
  levenshtein,
  normalizeAnswer,
  type BluffItHostView,
  type BluffItPhase,
  type BluffItPlayerView,
  type BluffOption,
  type BluffRevealOption,
} from '@dts/shared';
import type { GameContext, GameInstance, GameModule } from '../../../game-engine/types.js';
import { newId } from '../../../players/player.js';
import { drawFresh, shuffle } from '../../common/random.js';
import { BLUFF_FACTS, type BluffFact } from './facts.js';

export const REVEAL_MS = 9000;
export const TRUTH_POINTS = 500;
export const FOOL_POINTS = 250;

/** A fake that is the real answer (or a typo away from it) would give the game away, so it is refused. */
export function tooCloseToTruth(fake: string, truth: string): boolean {
  const a = normalizeAnswer(fake).replace(/\s/g, '');
  const b = normalizeAnswer(truth).replace(/\s/g, '');
  if (!a) return true;
  if (a === b) return true;
  return b.length >= 5 && levenshtein(a, b) <= 1;
}

interface Option {
  id: string;
  text: string;
  key: string;
  truth: boolean;
  authors: string[];
}

class BluffIt implements GameInstance {
  private round = 0;
  private readonly totalRounds: number;
  private readonly writeMs: number;
  private readonly pickMs: number;
  private readonly facts: BluffFact[];
  private phase: BluffItPhase = 'write';
  private deadline: number | null = null;
  private fakes = new Map<string, string>();
  private picks = new Map<string, string>();
  private options: Option[] = [];
  private eligible = new Set<string>();
  private roundPoints = new Map<string, number>();
  private timer: number | null = null;
  private fooledTotal = new Map<string, number>();

  constructor(private readonly ctx: GameContext) {
    this.totalRounds = Number(ctx.settings.rounds);
    this.writeMs = Number(ctx.settings.writeTime) * 1000;
    this.pickMs = Number(ctx.settings.voteTime) * 1000;
    this.facts = drawFresh(BLUFF_FACTS, this.totalRounds, ctx.random, ctx.roomCode, 'bluff-it');
  }

  private get fact(): BluffFact | undefined {
    return this.facts[this.round - 1];
  }

  start(): void {
    this.next();
  }

  private next(): void {
    this.round++;
    if (this.round > this.totalRounds) return this.finish();
    this.phase = 'write';
    this.fakes.clear();
    this.picks.clear();
    this.options = [];
    this.roundPoints.clear();
    this.eligible = new Set(this.ctx.connectedPlayers().map((p) => p.id));
    this.deadline = this.ctx.now() + this.writeMs;
    this.timer = this.ctx.setTimer(this.writeMs, () => this.closeWriting());
    this.ctx.sync();
  }

  handleInput(playerId: string, type: string, payload: unknown): void {
    const p = (payload ?? {}) as { round?: unknown; text?: unknown; id?: unknown };
    if (p.round !== this.round || !this.fact) return;
    if (this.deadline === null || this.ctx.now() > this.deadline) return;
    if (type === 'fake' && this.phase === 'write') {
      if (this.fakes.has(playerId)) return;
      const text = cleanText(p.text, BLUFF_MAX_LENGTH);
      if (text.length < 1) return;
      if (tooCloseToTruth(text, this.fact.answer)) {
        this.ctx.emitPlayer(playerId, 'bluff:rejected', { reason: 'That is the real answer! Write a fake one.' });
        return;
      }
      this.eligible.add(playerId);
      this.fakes.set(playerId, text);
      this.ctx.sync();
      if (this.everyone((id) => this.fakes.has(id))) this.closeWriting();
    } else if (type === 'pick' && this.phase === 'pick') {
      if (this.picks.has(playerId) || typeof p.id !== 'string') return;
      const option = this.options.find((o) => o.id === p.id);
      if (!option || option.authors.includes(playerId)) return;
      this.eligible.add(playerId);
      this.picks.set(playerId, option.id);
      this.ctx.sync();
      if (this.everyone((id) => this.picks.has(id))) this.closePicking();
    }
  }

  private everyone(done: (id: string) => boolean): boolean {
    const active = [...this.eligible].filter((id) => this.ctx.player(id)?.connected);
    return active.length > 0 && active.every(done);
  }

  private closeWriting(): void {
    if (this.phase !== 'write' || !this.fact) return;
    this.ctx.clearTimer(this.timer);
    // Identical fakes become one option credited to all their authors.
    const byKey = new Map<string, Option>();
    for (const [playerId, text] of this.fakes) {
      const key = normalizeAnswer(text);
      const existing = byKey.get(key);
      if (existing) existing.authors.push(playerId);
      else byKey.set(key, { id: newId(), text, key, truth: false, authors: [playerId] });
    }
    const truth: Option = { id: newId(), text: this.fact.answer, key: normalizeAnswer(this.fact.answer), truth: true, authors: [] };
    this.options = shuffle([truth, ...byKey.values()], this.ctx.random);
    if (byKey.size === 0) return this.reveal();
    this.phase = 'pick';
    this.deadline = this.ctx.now() + this.pickMs;
    this.timer = this.ctx.setTimer(this.pickMs, () => this.closePicking());
    this.ctx.sync();
  }

  private closePicking(): void {
    if (this.phase !== 'pick') return;
    this.ctx.clearTimer(this.timer);
    this.reveal();
  }

  private reveal(): void {
    const add = (id: string, pts: number) => this.roundPoints.set(id, (this.roundPoints.get(id) ?? 0) + pts);
    for (const [playerId, optionId] of this.picks) {
      const option = this.options.find((o) => o.id === optionId)!;
      if (option.truth) add(playerId, TRUTH_POINTS);
      else
        for (const author of option.authors) {
          add(author, FOOL_POINTS);
          this.fooledTotal.set(author, (this.fooledTotal.get(author) ?? 0) + 1);
        }
    }
    for (const [id, pts] of this.roundPoints) this.ctx.scores.award(id, pts);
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
    if (this.phase === 'write') this.closeWriting();
    else if (this.phase === 'pick') this.closePicking();
    else {
      this.ctx.clearTimer(this.timer);
      this.advance();
    }
  }

  onPlayerConnectionChanged(): void {
    this.checkAllIn();
  }

  onPlayerRemoved(playerId: string): void {
    this.eligible.delete(playerId);
    this.picks.delete(playerId);
    if (this.phase === 'write') this.fakes.delete(playerId);
    this.checkAllIn();
  }

  private checkAllIn(): void {
    if (this.phase === 'write' && this.fakes.size > 0 && this.everyone((id) => this.fakes.has(id))) this.closeWriting();
    else if (this.phase === 'pick' && this.picks.size > 0 && this.everyone((id) => this.picks.has(id))) this.closePicking();
  }

  private finish(): void {
    const best = [...this.fooledTotal.entries()].sort((a, b) => b[1] - a[1])[0];
    const name = best ? this.ctx.player(best[0])?.nickname : null;
    this.ctx.finish(best && name ? [`Master bluffer: ${name} (fooled ${best[1]} time${best[1] === 1 ? '' : 's'})`] : []);
  }

  private who(id: string) {
    const pl = this.ctx.player(id);
    return { playerId: id, nickname: pl?.nickname ?? 'Someone', color: pl?.color ?? '#8B5CF6' };
  }

  private publicOptions(exclude?: string): BluffOption[] {
    return this.options.filter((o) => !exclude || !o.authors.includes(exclude)).map((o) => ({ id: o.id, text: o.text }));
  }

  hostView(): BluffItHostView {
    const revealed = this.phase === 'reveal';
    return {
      game: 'bluff-it',
      phase: this.phase,
      round: this.round,
      totalRounds: this.totalRounds,
      fact: this.fact?.fact ?? '',
      writeTime: this.writeMs / 1000,
      voteTime: this.pickMs / 1000,
      deadline: this.deadline,
      submittedIds: [...this.fakes.keys()],
      pickedIds: [...this.picks.keys()],
      eligibleCount: [...this.eligible].filter((id) => this.ctx.player(id)?.connected).length,
      options: this.phase === 'pick' ? this.publicOptions() : null,
      reveal: revealed
        ? {
            truth: this.fact?.answer ?? '',
            options: this.options.map(
              (o): BluffRevealOption => ({
                id: o.id,
                text: o.text,
                truth: o.truth,
                authors: o.authors.map((a) => this.who(a)),
                pickedBy: [...this.picks.entries()].filter(([, opt]) => opt === o.id).map(([pid]) => this.who(pid)),
              }),
            ),
            points: [...this.roundPoints.entries()].map(([id, points]) => ({ ...this.who(id), points })).sort((a, b) => b.points - a.points),
          }
        : null,
      leaderboard: this.ctx.scores.leaderboard(),
      serverNow: this.ctx.now(),
    };
  }

  playerView(playerId: string): BluffItPlayerView {
    const picked = this.picks.get(playerId);
    const myOption = this.options.find((o) => o.authors.includes(playerId));
    return {
      game: 'bluff-it',
      phase: this.phase,
      round: this.round,
      totalRounds: this.totalRounds,
      fact: this.fact?.fact ?? '',
      deadline: this.deadline,
      myFake: this.fakes.get(playerId) ?? null,
      options: this.phase === 'pick' ? this.publicOptions(playerId) : null,
      myPick: picked ?? null,
      result:
        this.phase === 'reveal'
          ? {
              foundTruth: !!picked && !!this.options.find((o) => o.id === picked)?.truth,
              fooled: myOption ? [...this.picks.values()].filter((v) => v === myOption.id).length : 0,
              points: this.roundPoints.get(playerId) ?? 0,
              truth: this.fact?.answer ?? '',
            }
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

export const bluffIt: GameModule = {
  meta: getGameMeta('bluff-it')!,
  inputRateLimit: { perSecond: 3, burst: 6 },
  create: (ctx) => new BluffIt(ctx),
};
