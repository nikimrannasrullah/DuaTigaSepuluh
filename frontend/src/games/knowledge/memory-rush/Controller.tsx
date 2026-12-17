import { motion } from 'framer-motion';
import { Check, Eye, Lock, X } from 'lucide-react';
import { useState } from 'react';
import type { MemoryRushPlayerView } from '@dts/shared';
import type { ControllerProps } from '../../types';
import { TimerBar } from '../../../components/TimerBar';
import { getAudio } from '../../../audio/AudioManager';
import { CHOICE_STYLES } from '../brain-battle/choices';
import { PhoneRank, PhoneRankLine, PhoneWaiting } from '../../common/RoundScreens';
import { MemoryItems } from './Items';

export function MemoryRushController({ view, send, offset }: ControllerProps<MemoryRushPlayerView>) {
  const [pending, setPending] = useState(false);
  const audio = getAudio('controller');
  if (view.phase === 'leaderboard') return <PhoneRank rank={view.rank} score={view.score} />;
  if (view.phase === 'memorise') {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-6 p-4 text-center">
        <h2 className="flex items-center gap-2 text-3xl font-bold"><Eye className="size-8 text-cyan" /> Memorise!</h2>
        {view.items && <MemoryItems items={view.items} kind={view.kind} sequenceMs={900} />}
      </div>
    );
  }
  if (view.phase === 'reveal') {
    const r = view.result;
    return (
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className={`m-4 flex flex-1 flex-col items-center justify-center rounded-3xl px-6 text-center ${r?.correct ? 'bg-success/15' : 'bg-error/10'}`} data-testid="mr-result">
        {r?.correct ? <Check className="size-20 text-success" /> : <X className="size-20 text-error" />}
        <h2 className="mt-3 text-4xl font-bold">{r?.correct ? 'Correct!' : view.answered ? 'Not quite' : "Time's up"}</h2>
        {r?.correct ? <div className="mt-2 font-display text-3xl font-bold text-success">+{r.points}</div> : <p className="mt-3 text-lg text-muted">Answer: <span className="font-semibold text-ink">{r?.correctText}</span></p>}
        <PhoneRankLine rank={view.rank} score={view.score} />
      </motion.div>
    );
  }
  if (view.answered) return <PhoneWaiting icon={<Lock className="size-12 text-violet" />} title="Answer locked" detail={view.choices?.[view.myChoice ?? 0]} />;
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
      <TimerBar deadline={view.deadline} total={12} offset={offset} color="#8B5CF6" />
      <p className="text-center text-xl font-semibold leading-snug">{view.question}</p>
      <div className="grid flex-1 grid-cols-2 gap-3">
        {view.choices?.map((c, i) => {
          const st = CHOICE_STYLES[i];
          return (
            <button key={c} disabled={pending} onClick={() => answer(i)} className={`flex min-h-24 flex-col items-center justify-center gap-2 rounded-3xl p-3 ${st.bg} ${st.text} font-display text-xl font-semibold shadow-lg active:scale-95`} data-testid={`mr-choice-${i}`}>
              <st.icon className="size-6 fill-current opacity-80" />
              <span className="leading-tight">{c}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
