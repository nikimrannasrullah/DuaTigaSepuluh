import { motion } from 'framer-motion';
import { AlertTriangle, Check, Hand, Zap } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ReactionPlayerView } from '@dts/shared';
import type { ControllerProps } from '../../types';
import { getAudio } from '../../../audio/AudioManager';

export function ReactionController({ view, sendFast }: ControllerProps<ReactionPlayerView>) {
  const audio = getAudio('controller');
  const goShownAt = useRef<number | null>(null);
  const [localTapped, setLocalTapped] = useState<number | null>(null); // round number tapped locally
  const roundKey = `${view.round}`;

  // Record the moment the phone switched to green, as close to paint as React allows.
  useLayoutEffect(() => {
    goShownAt.current = view.phase === 'go' && view.status === 'go' ? performance.now() : view.phase === 'go' ? goShownAt.current : null;
  }, [view.phase, view.status, roundKey]);

  useEffect(() => {
    if (view.phase === 'go' && view.status === 'go') audio.vibrate(30);
    if (view.status === 'false_start') {
      audio.sfx('falseStart');
      audio.vibrate([60, 40, 60]);
    }
  }, [view.phase, view.status, audio]);

  const tapped = localTapped === view.round || view.status === 'tapped' || view.status === 'false_start';

  const onTap = () => {
    if (tapped || (view.phase !== 'ready' && view.phase !== 'go')) return;
    const green = view.phase === 'go' && goShownAt.current !== null;
    const clientMs = green ? Math.round(performance.now() - goShownAt.current!) : undefined;
    setLocalTapped(view.round);
    sendFast('tap', { round: view.round, early: !green, clientMs });
    if (green) audio.sfx('submit');
  };

  if (view.phase === 'results' || view.phase === 'leaderboard') {
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-6 text-center" data-testid="rr-result">
        {view.status === 'false_start' ? (
          <>
            <AlertTriangle className="size-16 text-error" />
            <h2 className="mt-3 text-4xl font-bold">False start</h2>
            <p className="mt-2 text-xl text-error">{view.points} pts</p>
          </>
        ) : view.timeMs !== null ? (
          <>
            <div className="label">Your reaction</div>
            <div className="font-display text-7xl font-bold text-cyan">{view.timeMs}<span className="text-3xl"> ms</span></div>
            <div className="mt-3 text-xl">Rank <span className="font-bold">#{view.rank}</span> · <span className="font-bold text-success">+{view.points}</span></div>
          </>
        ) : (
          <>
            <Hand className="size-16 text-muted" />
            <h2 className="mt-3 text-3xl font-bold">Too slow!</h2>
          </>
        )}
        <p className="mt-8 text-muted">Total: {view.score.toLocaleString()} pts</p>
      </div>
    );
  }

  const go = view.phase === 'go' && view.status === 'go' && !tapped;
  let label = 'Wait…';
  let sub = 'Tap when it turns green';
  let cls = 'bg-gradient-to-br from-[#7F1D1D] to-[#3B0D1E] text-error';
  if (go) {
    label = 'TAP!';
    sub = '';
    cls = 'bg-success text-bg';
  } else if (view.status === 'false_start' || (tapped && view.phase === 'ready')) {
    label = 'Too early!';
    sub = 'False start';
    cls = 'bg-error/30 text-error';
  } else if (tapped) {
    label = 'Tapped!';
    sub = 'Waiting for the others…';
    cls = 'bg-cyan/20 text-cyan';
  }

  return (
    <div className="flex flex-1 flex-col p-4">
      <div className="mb-3 text-center text-sm text-muted">Round {view.round} / {view.totalRounds}</div>
      <motion.button
        onPointerDown={onTap}
        className={`flex flex-1 select-none flex-col items-center justify-center rounded-[2.5rem] ${cls} touch-none`}
        animate={go ? { scale: [0.96, 1] } : {}}
        transition={{ duration: 0.08 }}
        data-testid="rr-button"
        aria-label="Reaction button"
      >
        {go ? <Zap className="size-24 fill-current" /> : tapped ? <Check className="size-20" /> : <Hand className="size-20" />}
        <span className="mt-4 font-display text-6xl font-bold">{label}</span>
        {sub && <span className="mt-2 text-lg opacity-80">{sub}</span>}
      </motion.button>
    </div>
  );
}
