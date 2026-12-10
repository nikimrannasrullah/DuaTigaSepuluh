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
};
