import fs from 'node:fs';
import path from 'node:path';
import { config } from '../config.js';

const AUDIO_EXT = /\.(ogg|mp3|m4a|wav|webm)$/i;

/**
 * Optional locally hosted audio files. Out of the box DuaTigaSepuluh generates its own original music and effects in
 * the browser (Web Audio). Dropping licensed files named after a track key (e.g. `music.knowledge.active.ogg`) into
 * AUDIO_ASSET_PATH overrides the generated version for that key.
 */
export function audioManifest(): Record<string, string> {
  const out: Record<string, string> = {};
  try {
    for (const file of fs.readdirSync(config.audioAssetPath)) {
      if (!AUDIO_EXT.test(file)) continue;
      const key = file.replace(AUDIO_EXT, '');
      if (/^[a-z0-9.\-_]+$/i.test(key)) out[key] = `/audio/${encodeURIComponent(file)}`;
    }
  } catch {
    // Folder missing is fine: the built-in generated audio is used.
  }
  return out;
}

export function audioDir(): string {
  return path.resolve(config.audioAssetPath);
}
