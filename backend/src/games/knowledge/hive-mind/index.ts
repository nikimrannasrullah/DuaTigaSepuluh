import {
  cleanText,
  getGameMeta,
  HIVE_MAX_ANSWER,
  HIVE_POINTS_PER_MATCH,
  HIVE_TOP_BONUS,
  type HiveGroup,
  type HiveMindHostView,
  type HiveMindPhase,
  type HiveMindPlayerView,
} from '@dts/shared';
import type { GameContext, GameInstance, GameModule } from '../../../game-engine/types.js';
import { pickFresh } from '../../../services/fresh.js';
import { autoGroup } from './grouping.js';
import { HIVE_MIND_PROMPTS } from './prompts.js';

export const REVEAL_MS = 9000;

interface Group {
  id: string;
  ids: string[];
}

class HiveMind implements GameInstance {
  private prompts: string[] = [];
  private index = -1;
  private phase: HiveMindPhase = 'answer';
  private deadline: number | null = null;
  private answers = new Map<string, { text: string; at: number }>();
  private eligible = new Set<string>();
  private groups: Group[] = [];
  private points = new Map<string, number>();
  private topIds = new Set<string>();
  private timer: number | null = null;
  private groupSeq = 0;
  private readonly answerMs: number;
  private readonly reviewMs: number;
  private matches = new Map<string, number>();

  constructor(private readonly ctx: GameContext) {
    this.answerMs = Number(ctx.settings.answerTime) * 1000;
    this.reviewMs = Number(ctx.settings.reviewTime) * 1000;
  }

  start(): void {
    this.prompts = pickFresh(HIVE_MIND_PROMPTS, Number(this.ctx.settings.rounds), this.ctx.seen('hive-mind'), (p) => p, this.ctx.random);
    this.next();
  }

  private next(): void {
    this.index++;
    if (this.index >= this.prompts.length) return this.finish();
    this.phase = 'answer';
    this.answers.clear();
    this.groups = [];
    this.points.clear();
    this.topIds.clear();
    this.eligible = new Set(this.ctx.connectedPlayers().map((p) => p.id));
    this.deadline = this.ctx.now() + this.answerMs;
    this.ctx.clearTimer(this.timer);
    this.timer = this.ctx.setTimer(this.answerMs, () => this.closeAnswers());
    this.ctx.sync();
  }

  handleInput(playerId: string, type: string, payload: unknown): void {
    const p = (payload ?? {}) as { round?: unknown; text?: unknown; from?: unknown; into?: unknown };
    if (p.round !== this.index + 1) return;
    if (type === 'answer' && this.phase === 'answer') {
      if (this.answers.has(playerId) || this.deadline === null || this.ctx.now() > this.deadline) return;
      const text = cleanText(p.text, HIVE_MAX_ANSWER);
      if (!text || !/[\p{L}\p{N}]/u.test(text)) return;
      this.eligible.add(playerId);
      this.answers.set(playerId, { text, at: this.ctx.now() });
      this.ctx.sync();
      if (this.allIn()) this.closeAnswers();
    } else if (type === 'merge' && this.ctx.isLeader(playerId)) {
      this.merge(p.from, p.into);
    } else if (type === 'done' && this.ctx.isLeader(playerId) && this.phase === 'review') {
      this.reveal();
    }
  }

  handleHostAction(type: string, payload: unknown): void {
    if (type === 'merge') {
      const p = (payload ?? {}) as { from?: unknown; into?: unknown };
      this.merge(p.from, p.into);
    } else if (type === 'skip') {
      if (this.phase === 'answer') this.closeAnswers();
      else if (this.phase === 'review') this.reveal();
      else {
        this.ctx.clearTimer(this.timer);
        this.advance();
      }
    }
  }

  private merge(from: unknown, into: unknown): void {
    if (this.phase !== 'review' || typeof from !== 'string' || typeof into !== 'string' || from === into) return;
    const a = this.groups.find((g) => g.id === from);
    const b = this.groups.find((g) => g.id === into);
    if (!a || !b) return;
    b.ids.push(...a.ids);
    this.groups = this.groups.filter((g) => g !== a);
    this.ctx.sync();
  }

  private allIn(): boolean {
    return this.answers.size > 0 && [...this.eligible].every((id) => !this.ctx.player(id)?.connected || this.answers.has(id));
  }

  private closeAnswers(): void {
    if (this.phase !== 'answer') return;
    this.ctx.clearTimer(this.timer);
    const ordered = [...this.answers.entries()].sort((a, b) => a[1].at - b[1].at).map(([playerId, a]) => ({ playerId, text: a.text }));
    this.groups = autoGroup(ordered).map((ids) => ({ id: `g${++this.groupSeq}`, ids }));
    // Nothing to merge when there are fewer than two groups.
    if (this.groups.length < 2) return this.reveal();
    this.phase = 'review';
    this.deadline = this.ctx.now() + this.reviewMs;
    this.timer = this.ctx.setTimer(this.reviewMs, () => this.reveal());
    this.ctx.sync();
  }

  private reveal(): void {
    if (this.phase === 'reveal') return;
    this.ctx.clearTimer(this.timer);
    this.groups = this.groups.filter((g) => g.ids.some((id) => this.answers.has(id)));
    const sizes = this.groups.map((g) => g.ids.length);
    const top = Math.max(0, ...sizes);
    for (const g of this.groups) {
      const n = g.ids.length;
      if (n < 2) continue;
      const isTop = n === top;
      if (isTop) for (const id of g.ids) this.topIds.add(id);
      for (const id of g.ids) {
        const pts = n * HIVE_POINTS_PER_MATCH + (isTop ? HIVE_TOP_BONUS : 0);
        this.points.set(id, pts);
        this.ctx.scores.award(id, pts);
        this.matches.set(id, (this.matches.get(id) ?? 0) + n - 1);
      }
    }
    this.groups.sort((a, b) => b.ids.length - a.ids.length);
    this.phase = 'reveal';
    this.deadline = null;
    this.ctx.sync();
    this.timer = this.ctx.setTimer(REVEAL_MS, () => this.advance());
  }

  private advance(): void {
    this.ctx.scores.commitRound();
    this.next();
  }

  onPlayerConnectionChanged(): void {
    if (this.phase === 'answer' && this.allIn()) this.closeAnswers();
  }

  onPlayerRemoved(playerId: string): void {
    this.eligible.delete(playerId);
    this.answers.delete(playerId);
    for (const g of this.groups) g.ids = g.ids.filter((id) => id !== playerId);
    this.groups = this.groups.filter((g) => g.ids.length > 0);
    if (this.phase === 'answer' && this.allIn()) this.closeAnswers();
  }

  private finish(): void {
    const highlights: string[] = [];
    const best = [...this.matches.entries()].sort((a, b) => b[1] - a[1])[0];
    if (best && best[1] > 0) highlights.push(`Queen bee: ${this.ctx.player(best[0])?.nickname ?? 'Someone'} (matched ${best[1]} answer${best[1] === 1 ? '' : 's'})`);
    this.ctx.finish(highlights);
  }

  private publicGroups(): HiveGroup[] {
    if (this.phase === 'answer') return [];
    return this.groups.map((g) => {
      const members = g.ids.flatMap((id) => {
        const pl = this.ctx.player(id);
        const a = this.answers.get(id);
        return pl && a ? [{ playerId: id, nickname: pl.nickname, color: pl.color, text: a.text }] : [];
      });
      return {
        id: g.id,
        label: members[0]?.text ?? '',
        members,
        points: this.phase === 'reveal' ? (this.points.get(g.ids[0]) ?? 0) : 0,
        top: this.phase === 'reveal' && g.ids.some((id) => this.topIds.has(id)),
      };
    });
  }

  private leaderName(): string | null {
    return this.ctx.players().find((p) => this.ctx.isLeader(p.id))?.nickname ?? null;
  }

  hostView(): HiveMindHostView {
    return {
      game: 'hive-mind',
      phase: this.phase,
      round: this.index + 1,
      totalRounds: this.prompts.length,
      prompt: this.prompts[this.index],
      answerTime: this.answerMs / 1000,
      reviewTime: this.reviewMs / 1000,
      deadline: this.deadline,
      answeredIds: [...this.answers.keys()],
      eligibleCount: [...this.eligible].filter((id) => this.ctx.player(id)?.connected || this.answers.has(id)).length,
      groups: this.publicGroups(),
      leaderName: this.leaderName(),
      leaderboard: this.ctx.scores.leaderboard(),
      serverNow: this.ctx.now(),
    };
  }

  playerView(playerId: string): HiveMindPlayerView {
    return {
      game: 'hive-mind',
      phase: this.phase,
      round: this.index + 1,
      totalRounds: this.prompts.length,
      prompt: this.prompts[this.index],
      deadline: this.deadline,
      myAnswer: this.answers.get(playerId)?.text ?? null,
      isLeader: this.ctx.isLeader(playerId),
      groups: this.publicGroups(),
      myGroupId: this.groups.find((g) => g.ids.includes(playerId))?.id ?? null,
      myPoints: this.points.get(playerId) ?? 0,
      score: this.ctx.scores.get(playerId),
      rank: this.ctx.scores.rankOf(playerId),
      serverNow: this.ctx.now(),
    };
  }

  dispose(): void {
    this.ctx.clearTimer(this.timer);
  }
}

export const hiveMind: GameModule = {
  meta: getGameMeta('hive-mind')!,
  inputRateLimit: { perSecond: 5, burst: 10 },
  create: (ctx) => new HiveMind(ctx),
};
