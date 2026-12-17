import { motion } from 'framer-motion';
import { Check, Lock, X } from 'lucide-react';
import { useState } from 'react';
import type { MisfitPlayerView } from '@dts/shared';
import { PhoneStanding } from '../../common/RevealBoard';
import type { ControllerProps } from '../../types';
import { TimerBar } from '../../../components/TimerBar';
import { getAudio } from '../../../audio/AudioManager';
import { CHOICE_STYLES } from '../brain-battle/choices';
import { PhoneWaiting } from '../../common/RoundScreens';

export function MisfitController({ view, send, offset, room }: ControllerProps<MisfitPlayerView>) {
  const total = Number(room.selectedGame?.settings.questionTime ?? 15);
  const [pending, setPending] = useState(false);
  const audio = getAudio('controller');
  if (view.phase === 'reveal') {
    const r = view.result;
    return (
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className={`m-4 flex flex-1 flex-col items-center justify-center rounded-3xl px-6 text-center ${r?.correct ? 'bg-success/15' : 'bg-error/10'}`} data-testid="mf-result">
        {r?.correct ? <Check className="size-20 text-success" /> : <X className="size-20 text-error" />}
        <h2 className="mt-3 text-4xl font-bold">{r?.correct ? 'Correct!' : view.myChoice !== null ? 'Not quite' : "Time's up"}</h2>
        {r?.correct ? <div className="mt-2 font-display text-3xl font-bold text-success">+{r.points}</div> : <p className="mt-3 text-lg text-muted">The misfit: <span className="font-semibold text-ink">{r?.correctText}</span></p>}
        {r && <p className="mt-4 text-sm text-muted">{r.reason}</p>}
        <PhoneStanding score={view.score} rank={view.rank} />
      </motion.div>
    );
  }
  if (view.myChoice !== null) return <PhoneWaiting icon={<Lock className="size-12 text-violet" />} title="Answer locked" detail={view.items[view.myChoice]} />;
  const answer = async (choice: number) => {
    if (pending) return;
    setPending(true);
    audio.sfx('submit');
    audio.vibrate(25);
    await send('answer', { round: view.round, choice });
    setPending(false);
  };
  return (
    <div className="flex flex-1 flex-col gap-4 p-4">
      <TimerBar deadline={view.deadline} total={total} offset={offset} color="#8B5CF6" />
      <p className="text-center text-xl font-semibold">Tap the one that doesn't belong</p>
      <div className="grid flex-1 grid-cols-2 gap-3">
        {view.items.map((c, i) => {
          const st = CHOICE_STYLES[i];
          return (
            <button key={c} disabled={pending} onClick={() => answer(i)} className={`flex min-h-24 flex-col items-center justify-center gap-2 rounded-3xl p-3 ${st.bg} ${st.text} font-display text-xl font-semibold shadow-lg active:scale-95`} data-testid={`mf-choice-${i}`}>
              <st.icon className="size-6 fill-current opacity-80" />
              <span className="leading-tight">{c}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
