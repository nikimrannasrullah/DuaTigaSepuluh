import { Check, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { PatternMemoryPlayerView } from '@dts/shared';
import type { ControllerProps } from '../../types';
import { TimerBar } from '../../../components/TimerBar';
import { getAudio } from '../../../audio/AudioManager';
import { PhoneRank } from '../../common/RoundScreens';
import { Pads, usePlayback } from './Pads';

export function PatternMemoryController({ view, sendFast, offset }: ControllerProps<PatternMemoryPlayerView>) {
  const audio = getAudio('controller');
  const lit = usePlayback(view.sequence, view.showStartsAt, view.stepMs, offset, view.phase === 'show');
  const [step, setStep] = useState(0);
  const [flash, setFlash] = useState<number | null>(null);
  const roundRef = useRef(view.round);
  useEffect(() => {
    roundRef.current = view.round;
    setStep(0);
  }, [view.round]);
  // The server is the source of truth for progress (e.g. after a reconnect).
  useEffect(() => {
    if (view.progress > step) setStep(view.progress);
  }, [view.progress]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (view.status === 'failed') {
      audio.sfx('wrong');
      audio.vibrate([60, 40, 60]);
    } else if (view.status === 'completed') audio.sfx('correct');
  }, [view.status, audio]);

  if (view.phase === 'leaderboard') return <PhoneRank rank={view.rank} score={view.score} color="text-cyan" />;
  if (view.phase === 'results') {
    const r = view.result;
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-6 text-center" data-testid="pm-result">
        {r?.completed ? <Check className="size-16 text-success" /> : <X className="size-16 text-error" />}
        <h2 className="mt-3 text-3xl font-bold">{r?.completed ? 'Perfect!' : `${r?.progress ?? 0} of ${view.length} steps`}</h2>
        <div className="mt-2 font-display text-3xl font-bold text-success">+{r?.points ?? 0}</div>
      </div>
    );
  }
  const playing = view.phase === 'input' && view.status === 'playing';
  const press = (pad: number) => {
    if (!playing) return;
    sendFast('press', { round: roundRef.current, step, pad });
    setStep((s) => s + 1);
    setFlash(pad * 100 + step);
    setTimeout(() => setFlash(null), 150);
    audio.vibrate(12);
    audio.sfx('click');
  };
  return (
    <div className="flex flex-1 flex-col gap-4 p-4 touch-none select-none">
      {view.phase === 'show' ? (
        <p className="text-center text-2xl font-bold">Watch closely…</p>
      ) : (
        <>
          <TimerBar deadline={view.deadline} total={view.length * 0.9 + 4} offset={offset} color="#22D3EE" />
          <p className="text-center text-xl font-bold" data-testid="pm-status">
            {view.status === 'completed' ? 'Done! Nice memory.' : view.status === 'failed' ? 'Oops, wrong pad!' : `Step ${Math.min(step + 1, view.length)} of ${view.length}`}
          </p>
        </>
      )}
      <Pads lit={view.phase === 'show' ? lit : flash} onPress={press} disabled={!playing} />
    </div>
  );
}
