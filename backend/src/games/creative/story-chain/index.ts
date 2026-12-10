import { getGameMeta, WRITE_LIMITS, type StoryChainHostView, type StoryChainPlayerView, type WriteVoteResult } from '@dts/shared';
import type { GameModule } from '../../../game-engine/types.js';
import { WriteVoteGame } from '../write-vote/engine.js';

export const STORY_READ_MS = 15000;
const FALLBACK = 'The day the school canteen started serving invisible food, nobody knew what to expect.';

type Line = { text: string; authorName: string | null; authorColor: string | null };

class StoryChain extends WriteVoteGame {
  protected readonly maxLength = WRITE_LIMITS.storyLine;
  private story: Line[] = [];
  private lineAuthors = new Map<string, number>();

  async start(): Promise<void> {
    const starter = (await this.ctx.content.getStoryStarter()) ?? FALLBACK;
    this.story = [{ text: starter, authorName: null, authorColor: null }];
    this.nextRound();
  }

  protected nextRound(): void {
    this.beginRound();
  }

  protected onWinner(winner: WriteVoteResult | null): void {
    if (!winner) return;
    this.story.push({ text: winner.text, authorName: winner.authorName, authorColor: winner.authorColor });
    this.lineAuthors.set(winner.authorId, (this.lineAuthors.get(winner.authorId) ?? 0) + 1);
  }

  /** After the last round everyone reads the finished story together. */
  protected afterLastRound(): void {
    this.phase = 'story';
    this.deadline = this.ctx.now() + STORY_READ_MS;
    this.ctx.sync();
    this.timer = this.ctx.setTimer(STORY_READ_MS, () => this.finish());
  }

  protected highlights(): string[] {
    const top = [...this.lineAuthors.entries()].sort((a, b) => b[1] - a[1])[0];
    return top ? [`Head author: ${this.ctx.player(top[0])?.nickname ?? 'Someone'} (${top[1]} line${top[1] === 1 ? '' : 's'} in the story)`] : [];
  }

  private get title(): string {
    const words = this.story[0]?.text.split(/\s+/).slice(0, 5).join(' ') ?? 'Our story';
    return `${words.replace(/[,.;:!?]+$/, '')}…`;
  }

  hostView(): StoryChainHostView {
    return { game: 'story-chain', title: this.title, story: this.story, isFinalLine: this.round === this.totalRounds, ...this.baseHost() };
  }

  playerView(playerId: string): StoryChainPlayerView {
    return { game: 'story-chain', title: this.title, story: this.story, isFinalLine: this.round === this.totalRounds, ...this.basePlayer(playerId) };
  }
}

export const storyChain: GameModule = {
  meta: getGameMeta('story-chain')!,
  inputRateLimit: { perSecond: 3, burst: 6 },
  create: (ctx) => new StoryChain(ctx),
};
