import { useEffect, useSyncExternalStore } from 'react';
import { getAudio, type AudioRole } from './AudioManager';
import type { MusicMood, MusicTheme } from './music';

/** Subscribe a component to audio prefs/unlock state. */
export function useAudio(role: AudioRole) {
  const audio = getAudio(role);
  const snapshot = useSyncExternalStore(
    (cb) => audio.subscribe(cb),
    () => JSON.stringify(audio.prefs) + audio.unlocked,
  );
  void snapshot;
  return audio;
}

/** Declaratively choose the host soundtrack; switching args crossfades to the new track. */
export function useMusic(theme: MusicTheme | null, mood: MusicMood, variant = 'main') {
  useEffect(() => {
    const audio = getAudio('host');
    if (theme) audio.playMusic(theme, mood, variant);
  }, [theme, mood, variant]);
}
