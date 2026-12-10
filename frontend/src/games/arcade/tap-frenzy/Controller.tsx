import { motion } from 'framer-motion';
import { Hand } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { TapFrenzyPlayerView } from '@dts/shared';
import type { ControllerProps } from '../../types';
import { getAudio } from '../../../audio/AudioManager';
import { useRemaining } from '../../../hooks/useServerClock';
import { TimerBar } from '../../../components/TimerBar';
import { PhoneRank } from '../../common/RoundScreens';
import { MODE_LABEL } from './Host';

const FLUSH_MS = 150;

export function TapFrenzyController({ view, sendFast, offset, room }: ControllerProps<TapFrenzyPlayerView>) {
  const total = Number(room.selectedGame?.settings.roundTime ?? 10);
  const audio = getAudio('controller');
  const buf = useRef('');
  const [local, setLocal] = useState(0);
  const lastSide = useRef<'L' | 'R' | null>(null);
  const roundRef = useRef(view.round);
  const count = Math.ceil(useRemaining(view.phase === 'ready' ? view.deadline : null, offset, 100) / 1000);

  useEffect(() => {
    setLocal(0);
    lastSide.current = null;
    buf.current = '';
    roundRef.current = view.round;
  }, [view.round]);
  useEffect(() => {
    if (view.phase === 'tapping') audio.vibrate(60);
  }, [view.phase, audio]);
  useEffect(() => {
    if (view.phase !== 'tapping') return;
    const id = setInterval(() => {
      if (!buf.current) return;
      sendFast('taps', { round: roundRef.current, seq: buf.current.slice(0, 40) });
      buf.current = buf.current.slice(40);
    }, FLUSH_MS);
    return () => clearInterval(id);
  }, [view.phase, sendFast]);

  if (view.phase === 'leaderboard') return <PhoneRank rank={view.rank} score={view.score} color="text-cyan" />;
  if (view.phase === 'results') {
    const r = view.result;
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-6 text-center" data-testid="tf-result">
        <div className="label">You tapped</div>
        <div className="font-display text-8xl font-bold text-cyan">{r?.taps ?? 0}</div>
        <div className="mt-3 text-xl">Place <span className="font-bold">#{r?.place ?? '–'}</span> · <span className="font-bold text-success">+{r?.points ?? 0}</span></div>
      </div>
    );
  }
  if (view.phase === 'ready') {
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
        <Hand className="size-14 text-cyan" />
        <h2 className="mt-3 text-3xl font-bold">{MODE_LABEL[view.mode]}</h2>
        <div className="mt-6 font-display text-8xl font-bold text-yellow">{count > 0 ? count : 'GO!'}</div>
      </div>
    );
  }

  const tap = (side: 'L' | 'R') => (e: React.PointerEvent) => {
    e.preventDefault();
    if (view.mode === 'alternate' && lastSide.current === side) {
      audio.vibrate(15);
      return;
    }
    lastSide.current = side;
    buf.current += side;
    setLocal((n) => n + 1);
    audio.vibrate(8);
  };
  const shown = Math.max(local, view.taps);
  const next = lastSide.current === 'L' ? 'R' : lastSide.current === 'R' ? 'L' : null;
  return (
    <div className="flex flex-1 flex-col gap-3 p-3 touch-none select-none">
      <TimerBar deadline={view.deadline} total={total} offset={offset} color="#22D3EE" />
      <div className="text-center font-display text-6xl font-bold tabular-nums" data-testid="tf-count">{shown}</div>
      {view.mode === 'tap' ? (
        <motion.button whileTap={{ scale: 0.94 }} onPointerDown={tap('L')} className="flex flex-1 items-center justify-center rounded-[2rem] bg-gradient-to-br from-cyan to-violet font-display text-5xl font-bold text-bg" data-testid="tf-button">
          TAP!
        </motion.button>
      ) : (
        <div className="grid flex-1 grid-cols-2 gap-3">
          {(['L', 'R'] as const).map((s) => (
            <motion.button key={s} whileTap={{ scale: 0.94 }} onPointerDown={tap(s)} className={`flex items-center justify-center rounded-[2rem] font-display text-4xl font-bold transition ${next === null || next === s ? 'bg-gradient-to-br from-cyan to-violet text-bg' : 'bg-white/5 text-muted'}`} data-testid={`tf-${s}`}>
              {s === 'L' ? 'LEFT' : 'RIGHT'}
            </motion.button>
          ))}
        </div>
      )}
    </div>
  );
}
