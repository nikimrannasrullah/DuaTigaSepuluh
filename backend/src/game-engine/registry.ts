import type { GameModule } from './types.js';
import { brainBattle } from '../games/knowledge/brain-battle/index.js';
import { drawAndGuess } from '../games/creative/draw-and-guess/index.js';
import { reactionRush } from '../games/arcade/reaction-rush/index.js';
import { closestWins } from '../games/knowledge/closest-wins/index.js';
import { memoryRush } from '../games/knowledge/memory-rush/index.js';
import { captionBattle } from '../games/creative/caption-battle/index.js';
import { storyChain } from '../games/creative/story-chain/index.js';
import { tapFrenzy } from '../games/arcade/tap-frenzy/index.js';
import { patternMemory } from '../games/arcade/pattern-memory/index.js';
import { emojiDecode } from '../games/knowledge/emoji-decode/index.js';
import { hiveMind } from '../games/knowledge/hive-mind/index.js';
import { fakeArtist } from '../games/creative/fake-artist/index.js';
import { oddOneOut } from '../games/creative/odd-one-out/index.js';
import { bombPass } from '../games/arcade/bomb-pass/index.js';
import { misfit } from '../games/knowledge/misfit/index.js';
import { rankIt } from '../games/knowledge/rank-it/index.js';
import { bluffIt } from '../games/creative/bluff-it/index.js';
import { mostLikely } from '../games/creative/most-likely/index.js';
import { stopTheClock } from '../games/arcade/stop-the-clock/index.js';
import { colourClash } from '../games/arcade/colour-clash/index.js';
import { createMixedModule } from '../games/mixed/index.js';

/**
 * All implemented game modules. Adding a game = create a module folder and register it here
 * (plus its entry in the shared catalogue and its host/controller components on the frontend).
 */
const SINGLE_GAMES: GameModule[] = [
  brainBattle,
  closestWins,
  memoryRush,
  misfit,
  rankIt,
  emojiDecode,
  hiveMind,
  drawAndGuess,
  captionBattle,
  storyChain,
  bluffIt,
  mostLikely,
  fakeArtist,
  oddOneOut,
  reactionRush,
  tapFrenzy,
  patternMemory,
  stopTheClock,
  colourClash,
  bombPass,
];

export const ALL_GAMES: GameModule[] = [...SINGLE_GAMES, createMixedModule(SINGLE_GAMES)];

export function buildRegistry(modules: GameModule[] = ALL_GAMES): Map<string, GameModule> {
  return new Map(modules.map((m) => [m.meta.id, m]));
}
