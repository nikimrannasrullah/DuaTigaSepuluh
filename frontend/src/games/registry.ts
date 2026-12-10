import type { GameUIRegistry } from './types';
import { BrainBattleHost } from './knowledge/brain-battle/Host';
import { BrainBattleController } from './knowledge/brain-battle/Controller';
import { DrawGuessHost } from './creative/draw-and-guess/Host';
import { DrawGuessController } from './creative/draw-and-guess/Controller';
import { ReactionHost } from './arcade/reaction-rush/Host';
import { ReactionController } from './arcade/reaction-rush/Controller';

/** Each game module ships its own host screen and its own phone controller. */
export const GAME_UI: GameUIRegistry = {
  'brain-battle': { Host: BrainBattleHost, Controller: BrainBattleController },
  'draw-and-guess': { Host: DrawGuessHost, Controller: DrawGuessController },
  'reaction-rush': { Host: ReactionHost, Controller: ReactionController },
};
