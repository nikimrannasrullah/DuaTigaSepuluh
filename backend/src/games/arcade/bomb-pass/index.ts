import {
  BOMB_CORRECT_POINTS,
  BOMB_SURVIVOR_POINTS,
  BOMB_WRONG_LOCK_MS,
  getGameMeta,
  type BombBoom,
  type BombHolder,
  type BombPassHostView,
  type BombPassPhase,
  type BombPassPlayerView,
} from '@dts/shared';
import type { GameContext, GameInstance, GameModule } from '../../../game-engine/types.js';
import { drawQuestion, type BuiltQuestion } from './deck.js';

export const BOOM_MS = 6000;
export const FUSES: Record<string, [number, number]> = { short: [15, 30], medium: [25, 45], long: [40, 70] };

class BombPass implements GameInstance {
  private round = 0;
  private readonly totalRounds: number;
  private phase: BombPassPhase = 'live';
  private holderId: string | null = null;
  private previousHolder: string | null = null;
  private lastLoser: string | null = null;
  private question: (BuiltQuestion & { id: string }) | null = null;
  private qSeq = 0;
  private lockedUntil: number | null = null;
  private wrongs = 0;
  private passes = 0;
  private litAt: number | null = null;
  private boom: BombBoom | null = null;
  private roundPoints = new Map<string, number>();
  private fuseTimer: number | null = null;
  private timer: number | null = null;
  private explosions = new Map<string, number>();
  private answered = new Map<string, number>();

  constructor(private readonly ctx: GameContext) {
    this.totalRounds = Number(ctx.settings.rounds);
  }

  start(): void {
    this.next();
  }

  private next(): void {
    this.round++;
    const players = this.ctx.connectedPlayers();
    if (this.round > this.totalRounds || players.length < 2) return this.finish();
    const [lo, hi] = FUSES[String(this.ctx.settings.fuse)] ?? FUSES.medium;
    const fuseMs = Math.round((lo + this.ctx.random() * (hi - lo)) * 1000);
    const pool = players.length > 1 ? players.filter((p) => p.id !== this.lastLoser) : players;
    this.phase = 'live';
    this.boom = null;
    this.passes = 0;
    this.previousHolder = null;
    this.roundPoints.clear();
    this.litAt = this.ctx.now();
    this.give(pool[Math.floor(this.ctx.random() * pool.length)].id);
    this.ctx.clearTimer(this.fuseTimer);
    this.fuseTimer = this.ctx.setTimer(fuseMs, () => this.explode());
  }

  private give(playerId: string): void {
    this.holderId = playerId;
    this.wrongs = 0;
    this.lockedUntil = null;
    this.newQuestion();
  }

  private newQuestion(): void {
    const q = drawQuestion(this.ctx.seen('bomb-pass'), this.ctx.random);
    this.question = { ...q, id: `q${++this.qSeq}` };
    this.ctx.sync();
  }

  handleInput(playerId: string, type: string, payload: unknown): void {
    if (type !== 'answer' || this.phase !== 'live' || playerId !== this.holderId || !this.question) return;
    const p = (payload ?? {}) as { id?: unknown; choice?: unknown };
    if (p.id !== this.question.id || !Number.isInteger(p.choice)) return;
    if (this.lockedUntil !== null && this.ctx.now() < this.lockedUntil) return;
    if (p.choice === this.question.correct) {
      this.award(playerId, BOMB_CORRECT_POINTS);
      this.answered.set(playerId, (this.answered.get(playerId) ?? 0) + 1);
      this.passes++;
      this.pass(playerId);
    } else {
      this.wrongs++;
      this.lockedUntil = this.ctx.now() + BOMB_WRONG_LOCK_MS;
      this.ctx.clearTimer(this.timer);
      this.timer = this.ctx.setTimer(BOMB_WRONG_LOCK_MS, () => {
        if (this.phase === 'live' && this.holderId === playerId) this.newQuestion();
      });
      this.ctx.sync();
    }
  }

  private award(id: string, n: number): void {
    this.ctx.scores.award(id, n);
    this.roundPoints.set(id, (this.roundPoints.get(id) ?? 0) + n);
  }

  /** Hand the bomb to someone else (not straight back to who just passed it, if there is a choice). */
  private pass(fromId: string): void {
    this.ctx.clearTimer(this.timer);
    const others = this.ctx.connectedPlayers().filter((p) => p.id !== fromId);
    if (others.length === 0) return this.explode();
    const fresh = others.length > 1 ? others.filter((p) => p.id !== this.previousHolder) : others;
    this.previousHolder = fromId;
    this.give(fresh[Math.floor(this.ctx.random() * fresh.length)].id);
  }

  private explode(): void {
    if (this.phase !== 'live') return;
    this.ctx.clearTimer(this.timer);
    this.ctx.clearTimer(this.fuseTimer);
    const loser = this.holderId ? this.ctx.player(this.holderId) : undefined;
    const survivors = this.ctx.connectedPlayers().filter((p) => p.id !== this.holderId);
    for (const s of survivors) this.award(s.id, BOMB_SURVIVOR_POINTS);
    if (loser) {
      this.explosions.set(loser.id, (this.explosions.get(loser.id) ?? 0) + 1);
      this.lastLoser = loser.id;
    }
    this.boom = { loser: loser ? this.holder(loser.id) : null, survivorPoints: BOMB_SURVIVOR_POINTS, survivors: survivors.length };
    this.phase = 'boom';
    this.question = null;
    this.lockedUntil = null;
    this.ctx.sync();
    this.timer = this.ctx.setTimer(BOOM_MS, () => this.advance());
  }

  private advance(): void {
    this.ctx.scores.commitRound();
    this.next();
  }

  handleHostAction(type: string): void {
    if (type !== 'skip') return;
    if (this.phase === 'live') this.explode();
    else {
      this.ctx.clearTimer(this.timer);
      this.advance();
    }
  }

  onPlayerConnectionChanged(playerId: string, connected: boolean): void {
    if (!connected && this.phase === 'live' && playerId === this.holderId) this.pass(playerId);
  }

  onPlayerRemoved(playerId: string): void {
    if (this.phase === 'live' && playerId === this.holderId) this.pass(playerId);
    if (this.previousHolder === playerId) this.previousHolder = null;
  }

  private holder(id: string | null): BombHolder | null {
    const p = id ? this.ctx.player(id) : undefined;
    return p ? { playerId: p.id, nickname: p.nickname, color: p.color } : null;
  }

  private finish(): void {
    const highlights: string[] = [];
    const quick = [...this.answered.entries()].sort((a, b) => b[1] - a[1])[0];
    if (quick) highlights.push(`Hot hands: ${this.ctx.player(quick[0])?.nickname ?? 'Someone'} (${quick[1]} pass${quick[1] === 1 ? '' : 'es'})`);
    const unlucky = [...this.explosions.entries()].sort((a, b) => b[1] - a[1])[0];
    if (unlucky && unlucky[1] > 1) highlights.push(`Most explosive: ${this.ctx.player(unlucky[0])?.nickname ?? 'Someone'} (${unlucky[1]} booms)`);
    this.ctx.finish(highlights);
  }

  private publicQuestion() {
    return this.question ? { id: this.question.id, text: this.question.text, choices: this.question.choices } : null;
  }

  hostView(): BombPassHostView {
    return {
      game: 'bomb-pass',
      phase: this.phase,
      round: this.round,
      totalRounds: this.totalRounds,
      holder: this.holder(this.holderId),
      question: this.publicQuestion(),
      passes: this.passes,
      litAt: this.litAt,
      boom: this.boom,
      leaderboard: this.ctx.scores.leaderboard(),
      serverNow: this.ctx.now(),
    };
  }

  playerView(playerId: string): BombPassPlayerView {
    const holding = this.phase === 'live' && this.holderId === playerId;
    return {
      game: 'bomb-pass',
      phase: this.phase,
      round: this.round,
      totalRounds: this.totalRounds,
      holding,
      holderName: this.holder(this.holderId)?.nickname ?? null,
      question: holding ? this.publicQuestion() : null,
      lockedUntil: holding ? this.lockedUntil : null,
      wrongs: holding ? this.wrongs : 0,
      litAt: this.litAt,
      boom: this.boom ? { ...this.boom, exploded: this.boom.loser?.playerId === playerId, myPoints: this.roundPoints.get(playerId) ?? 0 } : null,
      score: this.ctx.scores.get(playerId),
      rank: this.ctx.scores.rankOf(playerId),
      serverNow: this.ctx.now(),
    };
  }

  dispose(): void {
    this.ctx.clearTimer(this.timer);
    this.ctx.clearTimer(this.fuseTimer);
  }
}

export const bombPass: GameModule = {
  meta: getGameMeta('bomb-pass')!,
  inputRateLimit: { perSecond: 4, burst: 8 },
  create: (ctx) => new BombPass(ctx),
};
