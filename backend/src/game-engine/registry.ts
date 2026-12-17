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

/**
 * All implemented game modules. Adding a game = create a module folder and register it here
 * (plus its entry in the shared catalogue and its host/controller components on the frontend).
 */
export const ALL_GAMES: GameModule[] = [
  brainBattle, closestWins, memoryRush, emojiDecode, hiveMind,
  drawAndGuess, captionBattle, storyChain, fakeArtist, oddOneOut,
  reactionRush, tapFrenzy, patternMemory, bombPass,
];

export function buildRegistry(modules: GameModule[] = ALL_GAMES): Map<string, GameModule> {
  return new Map(modules.map((m) => [m.meta.id, m]));
}
