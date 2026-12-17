import { motion } from 'framer-motion';
import { Check, Lock, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { EmojiDecodePlayerView } from '@dts/shared';
import type { ControllerProps } from '../../types';
import { TimerBar } from '../../../components/TimerBar';
import { getAudio } from '../../../audio/AudioManager';
import { PhoneRankLine, PhoneWaiting } from '../../common/RoundScreens';
import { CHOICE_STYLES } from '../brain-battle/choices';

export function EmojiDecodeController({ view, send, offset, room }: ControllerProps<EmojiDecodePlayerView>) {
  const total = Number(room.selectedGame?.settings.questionTime ?? 20);
  const [pending, setPending] = useState(false);
  const audio = getAudio('controller');
  const lastKey = useRef('');
  useEffect(() => {
    const key = `${view.round}-${view.phase}`;
    if (key === lastKey.current || view.phase !== 'reveal' || view.myChoice === null) return;
    lastKey.current = key;
    audio.sfx(view.result?.correct ? 'correct' : 'wrong');
    audio.vibrate(view.result?.correct ? 60 : [40, 40, 40]);
  }, [view.round, view.phase, view.myChoice, view.result?.correct, audio]);

  if (view.phase === 'reveal') {
    const r = view.result;
    return (
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="flex flex-1 flex-col items-center justify-center px-6 text-center" data-testid="ed-result">
        {r?.correct ? <Check className="size-16 text-success" /> : <X className="size-16 text-error" />}
        <div className="mt-2 text-3xl font-bold">{r?.correct ? 'Correct!' : view.myChoice === null ? 'Too slow!' : 'Not quite'}</div>
        <div className="mt-3 text-sm text-muted">The answer was</div>
        <div className="font-display text-2xl font-bold text-success">{r ? view.puzzle.choices[r.correctIndex] : ''}</div>
        {r?.correct && <div className="mt-3 font-display text-3xl font-bold text-success">+{r.points}</div>}
        <PhoneRankLine rank={view.rank} score={view.score} />
      </motion.div>
    );
  }
  if (view.myChoice !== null) return <PhoneWaiting icon={<Lock className="size-12 text-violet" />} title="Answer locked in" detail={view.puzzle.choices[view.myChoice]} />;

  const answer = async (choice: number) => {
    if (pending) return;
    setPending(true);
    audio.sfx('submit');
    audio.vibrate(25);
    await send('answer', { round: view.round, choice });
    setPending(false);
  };
  return (
    <div className="flex flex-1 flex-col gap-3 p-4">
      <div>
        <div className="mb-1 flex justify-between text-xs text-muted">
          <span>Puzzle {view.round}/{view.totalRounds}</span>
          <span>{view.puzzle.category}</span>
        </div>
        <TimerBar deadline={view.deadline} total={total} offset={offset} color="#8B5CF6" />
      </div>
      <div className="text-center text-5xl leading-tight tracking-widest">{view.puzzle.emojis}</div>
      <div className="grid flex-1 grid-cols-1 gap-3">
        {view.puzzle.choices.map((c, i) => {
          const st = CHOICE_STYLES[i];
          return (
            <button
              key={c}
              disabled={pending}
              onClick={() => void answer(i)}
              className={`flex min-h-16 items-center gap-3 rounded-3xl px-4 py-3 text-left ${st.bg} ${st.text} font-display text-lg font-semibold shadow-lg transition active:scale-95`}
              data-testid={`choice-${i}`}
            >
              <st.icon className="size-6 shrink-0 fill-current opacity-80" />
              <span className="leading-tight">{c}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
