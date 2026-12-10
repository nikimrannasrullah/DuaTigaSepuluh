import { getGameMeta, WRITE_LIMITS, type CaptionBattleHostView, type CaptionBattlePlayerView, type CaptionScene } from '@dts/shared';
import type { GameModule } from '../../../game-engine/types.js';
import { WriteVoteGame } from '../write-vote/engine.js';

const FALLBACK: CaptionScene[] = [
  { emoji: '🐈💼📊', scenario: 'A cat in a tiny suit presents the quarterly results to the board.' },
  { emoji: '🦖🛒🥬', scenario: 'A dinosaur pushes a shopping trolley down the vegetable aisle.' },
  { emoji: '🐧🏖️🍹', scenario: 'A penguin on holiday sips a cold drink on a tropical beach.' },
];

class CaptionBattle extends WriteVoteGame {
  protected readonly maxLength = WRITE_LIMITS.caption;
  private scenes: CaptionScene[] = [];

  async start(): Promise<void> {
    const loaded = await this.ctx.content.getCaptionScenes(this.totalRounds);
    this.scenes = loaded.length ? loaded : FALLBACK;
    this.nextRound();
  }

  protected nextRound(): void {
    this.beginRound();
  }

  private get scene(): CaptionScene {
    return this.scenes[(this.round - 1) % this.scenes.length];
  }

  hostView(): CaptionBattleHostView {
    return { game: 'caption-battle', scene: this.scene, ...this.baseHost() };
  }

  playerView(playerId: string): CaptionBattlePlayerView {
    return { game: 'caption-battle', scene: this.scene, ...this.basePlayer(playerId) };
  }
}

export const captionBattle: GameModule = {
  meta: getGameMeta('caption-battle')!,
  inputRateLimit: { perSecond: 3, burst: 6 },
  create: (ctx) => new CaptionBattle(ctx),
};
