import { motion } from 'framer-motion';
import { Lock, Send, Target } from 'lucide-react';
import { useEffect, useState } from 'react';
import { isYearQuestion, type ClosestWinsPlayerView } from '@dts/shared';
import type { ControllerProps } from '../../types';
import { TimerBar } from '../../../components/TimerBar';
import { Button } from '../../../components/Button';
import { getAudio } from '../../../audio/AudioManager';
import { PhoneRank, PhoneRankLine, PhoneWaiting } from '../../common/RoundScreens';
import { fmt } from './Host';

export function ClosestWinsController({ view, send, offset, room }: ControllerProps<ClosestWinsPlayerView>) {
  const total = Number(room.selectedGame?.settings.questionTime ?? 25);
  const [value, setValue] = useState('');
  const [pending, setPending] = useState(false);
  const audio = getAudio('controller');
  useEffect(() => setValue(''), [view.round]);
  const year = isYearQuestion(view.question.text, view.question.unit);

  if (view.phase === 'leaderboard') return <PhoneRank rank={view.rank} score={view.score} />;
  if (view.phase === 'reveal') {
    const r = view.result;
    return (
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="flex flex-1 flex-col items-center justify-center px-6 text-center" data-testid="cw-result">
        <div className="label">The answer</div>
        <div className="font-display text-5xl font-bold text-success">{r ? fmt(r.answer, year) : '–'} <span className="text-2xl">{view.question.unit}</span></div>
        {view.myGuess !== null ? (
          <>
            <p className="mt-4 text-lg text-muted">You guessed <span className="font-bold text-ink">{fmt(view.myGuess, year)}</span></p>
            <div className="mt-3 text-3xl font-bold">#{r?.place ?? '–'} closest</div>
            <div className="mt-1 font-display text-3xl font-bold text-success">+{r?.points ?? 0}</div>
          </>
        ) : (
          <p className="mt-4 text-lg text-muted">No guess this time.</p>
        )}
        <PhoneRankLine rank={view.rank} score={view.score} />
      </motion.div>
    );
  }
  if (view.myGuess !== null) return <PhoneWaiting icon={<Lock className="size-12 text-violet" />} title="Guess locked in" detail={`${fmt(view.myGuess, year)} ${view.question.unit ?? ''}`} />;

  const submit = async () => {
    if (!value.trim() || pending) return;
    setPending(true);
    audio.sfx('submit');
    audio.vibrate(25);
    const res = await send('guess', { round: view.round, value: value.trim() });
    if (!res.ok) audio.sfx('wrong');
    setPending(false);
  };
  return (
    <div className="flex flex-1 flex-col gap-4 p-4">
      <div>
        <div className="mb-1 flex justify-between text-xs text-muted">
          <span>Question {view.round}/{view.totalRounds}</span>
          <span>{view.question.category}</span>
        </div>
        <TimerBar deadline={view.deadline} total={total} offset={offset} color="#8B5CF6" />
      </div>
      <p className="text-center text-lg font-semibold leading-snug">{view.question.text}</p>
      <form className="flex flex-1 flex-col justify-center gap-4" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
        <div className="flex items-center gap-2">
          <Target className="size-8 shrink-0 text-cyan" />
          <input
            className="input text-center font-display text-3xl"
            value={value}
            onChange={(e) => setValue(e.target.value.replace(/[^\d.,-]/g, ''))}
            inputMode="decimal"
            placeholder={view.question.unit ? `Your guess (${view.question.unit})` : 'Your guess'}
            maxLength={16}
            autoFocus
            autoComplete="off"
            data-testid="cw-input"
          />
        </div>
        <Button type="submit" size="lg" icon={<Send className="size-5" />} disabled={!value.trim()} loading={pending} audioRole="controller" silent data-testid="cw-submit">
          Lock in
        </Button>
      </form>
    </div>
  );
}
