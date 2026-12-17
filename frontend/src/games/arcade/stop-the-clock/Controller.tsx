import { motion } from 'framer-motion';
import { Check, Target } from 'lucide-react';
import { useLayoutEffect, useRef, useState } from 'react';
import type { StopClockPlayerView } from '@dts/shared';
import { PhoneRankLine } from '../../common/RoundScreens';
import type { ControllerProps } from '../../types';
import { getAudio } from '../../../audio/AudioManager';
import { RunningClock, secs } from './Clock';

export function StopTheClockController({ view, sendFast, offset }: ControllerProps<StopClockPlayerView>) {
  const audio = getAudio('controller');
  const shownAt = useRef<number | null>(null);
  const [localStop, setLocalStop] = useState<number | null>(null);

  // Remember when this phone started showing the running clock, so network delay doesn't count against the player.
  useLayoutEffect(() => {
    if (view.phase === 'running' && shownAt.current === null) {
      shownAt.current = performance.now();
      audio.vibrate(40);
    }
    if (view.phase !== 'running') shownAt.current = null;
  }, [view.phase, view.round, audio]);

  if (view.phase === 'results') {
    const r = view.result;
    return (
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="flex flex-1 flex-col items-center justify-center px-6 text-center" data-testid="sc-result">
        <div className="label">Target {secs(view.targetMs)} s · you stopped at</div>
        <div className="font-display text-7xl font-bold text-cyan">{r?.stoppedMs != null ? secs(r.stoppedMs) : '–'}</div>
        {r?.offMs != null && <p className="mt-2 text-xl">{r.offMs <= 20 ? 'PERFECT! 🎯' : `${secs(r.offMs)} s ${r.stoppedMs! < view.targetMs ? 'early' : 'late'}`}</p>}
        <div className="mt-3 text-xl">Place <span className="font-bold">#{r?.place ?? '–'}</span> · <span className="font-bold text-success">+{r?.points ?? 0}</span></div>
        <PhoneRankLine rank={view.rank} score={view.score} />
      </motion.div>
    );
  }
  if (view.phase === 'ready') {
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
        <Target className="size-14 text-cyan" />
        <p className="mt-3 text-xl text-muted">Stop at exactly</p>
        <div className="font-display text-8xl font-bold text-yellow">{secs(view.targetMs)}</div>
        <p className="mt-2 text-muted">Get ready…</p>
      </div>
    );
  }
  const stopped = view.stopped || localStop === view.round;
  if (stopped) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
        <Check className="size-16 text-success" />
        <h2 className="mt-3 text-3xl font-bold">Stopped!</h2>
        <p className="mt-2 text-muted">Waiting for the others…</p>
      </div>
    );
  }
  const stop = (e: React.PointerEvent) => {
    e.preventDefault();
    const clientMs = shownAt.current !== null ? Math.round(performance.now() - shownAt.current) : undefined;
    setLocalStop(view.round);
    sendFast('stop', { round: view.round, clientMs });
    audio.sfx('submit');
    audio.vibrate(30);
  };
  return (
    <div className="flex flex-1 flex-col gap-4 p-4 touch-none select-none">
      <div className="text-center">
        <RunningClock startedAt={view.startedAt} offset={offset} visibleMs={view.visibleMs} className="text-6xl text-cyan" />
        <p className="text-muted">Target {secs(view.targetMs)} s</p>
      </div>
      <motion.button whileTap={{ scale: 0.94 }} onPointerDown={stop} className="flex flex-1 items-center justify-center rounded-[2rem] bg-gradient-to-br from-error to-warning font-display text-6xl font-bold text-bg" data-testid="sc-stop">
        STOP
      </motion.button>
    </div>
  );
}
