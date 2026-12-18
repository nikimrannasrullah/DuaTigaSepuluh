import type { GameUIRegistry } from './types';
import { BrainBattleHost } from './knowledge/brain-battle/Host';
import { BrainBattleController } from './knowledge/brain-battle/Controller';
import { ClosestWinsHost } from './knowledge/closest-wins/Host';
import { ClosestWinsController } from './knowledge/closest-wins/Controller';
import { MemoryRushHost } from './knowledge/memory-rush/Host';
import { MemoryRushController } from './knowledge/memory-rush/Controller';
import { DrawGuessHost } from './creative/draw-and-guess/Host';
import { DrawGuessController } from './creative/draw-and-guess/Controller';
import { CaptionBattleHost } from './creative/caption-battle/Host';
import { CaptionBattleController } from './creative/caption-battle/Controller';
import { StoryChainHost } from './creative/story-chain/Host';
import { StoryChainController } from './creative/story-chain/Controller';
import { ReactionHost } from './arcade/reaction-rush/Host';
import { ReactionController } from './arcade/reaction-rush/Controller';
import { TapFrenzyHost } from './arcade/tap-frenzy/Host';
import { TapFrenzyController } from './arcade/tap-frenzy/Controller';
import { PatternMemoryHost } from './arcade/pattern-memory/Host';
import { PatternMemoryController } from './arcade/pattern-memory/Controller';
import { EmojiDecodeHost } from './knowledge/emoji-decode/Host';
import { EmojiDecodeController } from './knowledge/emoji-decode/Controller';
import { HiveMindHost } from './knowledge/hive-mind/Host';
import { HiveMindController } from './knowledge/hive-mind/Controller';
import { FakeArtistHost } from './creative/fake-artist/Host';
import { FakeArtistController } from './creative/fake-artist/Controller';
import { OddOneOutHost } from './creative/odd-one-out/Host';
import { OddOneOutController } from './creative/odd-one-out/Controller';
import { BombPassHost } from './arcade/bomb-pass/Host';
import { BombPassController } from './arcade/bomb-pass/Controller';
import { MisfitHost } from './knowledge/misfit/Host';
import { MisfitController } from './knowledge/misfit/Controller';
import { RankItHost } from './knowledge/rank-it/Host';
import { RankItController } from './knowledge/rank-it/Controller';
import { BluffItHost } from './creative/bluff-it/Host';
import { BluffItController } from './creative/bluff-it/Controller';
import { MostLikelyHost } from './creative/most-likely/Host';
import { MostLikelyController } from './creative/most-likely/Controller';
import { StopTheClockHost } from './arcade/stop-the-clock/Host';
import { StopTheClockController } from './arcade/stop-the-clock/Controller';
import { ColourClashHost } from './arcade/colour-clash/Host';
import { ColourClashController } from './arcade/colour-clash/Controller';
import { MixedHost } from './mixed/Host';
import { MixedController } from './mixed/Controller';

/** Each game module ships its own host screen and its own phone controller. */
export const GAME_UI: GameUIRegistry = {
  'brain-battle': { Host: BrainBattleHost, Controller: BrainBattleController },
  'closest-wins': { Host: ClosestWinsHost, Controller: ClosestWinsController },
  'memory-rush': { Host: MemoryRushHost, Controller: MemoryRushController },
  'draw-and-guess': { Host: DrawGuessHost, Controller: DrawGuessController },
  'caption-battle': { Host: CaptionBattleHost, Controller: CaptionBattleController },
  'story-chain': { Host: StoryChainHost, Controller: StoryChainController },
  'reaction-rush': { Host: ReactionHost, Controller: ReactionController },
  'tap-frenzy': { Host: TapFrenzyHost, Controller: TapFrenzyController },
  'pattern-memory': { Host: PatternMemoryHost, Controller: PatternMemoryController },
  'emoji-decode': { Host: EmojiDecodeHost, Controller: EmojiDecodeController },
  'hive-mind': { Host: HiveMindHost, Controller: HiveMindController },
  'fake-artist': { Host: FakeArtistHost, Controller: FakeArtistController },
  'odd-one-out': { Host: OddOneOutHost, Controller: OddOneOutController },
  'bomb-pass': { Host: BombPassHost, Controller: BombPassController },
  misfit: { Host: MisfitHost, Controller: MisfitController },
  'rank-it': { Host: RankItHost, Controller: RankItController },
  'bluff-it': { Host: BluffItHost, Controller: BluffItController },
  'most-likely': { Host: MostLikelyHost, Controller: MostLikelyController },
  'stop-the-clock': { Host: StopTheClockHost, Controller: StopTheClockController },
  'colour-clash': { Host: ColourClashHost, Controller: ColourClashController },
  mixed: { Host: MixedHost, Controller: MixedController },
};
