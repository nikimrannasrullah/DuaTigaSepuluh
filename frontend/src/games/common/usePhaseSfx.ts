import { useEffect, useRef } from 'react';
import { getAudio } from '../../audio/AudioManager';
import type { SfxName } from '../../audio/sfx';

/** Host: play a sound once whenever the round/phase changes. */
export function usePhaseSfx(round: number, phase: string, pick: (phase: string) => SfxName | null) {
  const last = useRef('');
  useEffect(() => {
    const key = `${round}-${phase}`;
    if (key === last.current) return;
    last.current = key;
    const name = pick(phase);
    if (name) getAudio('host').sfx(name);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round, phase]);
}
