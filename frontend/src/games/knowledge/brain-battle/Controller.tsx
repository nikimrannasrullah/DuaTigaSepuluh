import { motion } from 'framer-motion';
import { Check, Lock, Send, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { BrainBattlePlayerView } from '@dts/shared';
import type { ControllerProps } from '../../types';
import { TimerBar } from '../../../components/TimerBar';
import { Button } from '../../../components/Button';
import { getAudio } from '../../../audio/AudioManager';
import { CHOICE_STYLES } from './choices';
import { PhoneRankLine } from '../../common/RoundScreens';

export function BrainBattleController({ view, send, offset, room }: ControllerProps<BrainBattlePlayerView>) {
  const questionTime = Number(room.selectedGame?.settings.questionTime ?? 20);
  const { phase, question: q } = view;
  const [value, setValue] = useState('');
  const [pending, setPending] = useState(false);
  const audio = getAudio('controller');
  const lastKey = useRef('');

  useEffect(() => setValue(''), [view.round]);
  useEffect(() => {
    const key = `${view.round}-${phase}`;
    if (key === lastKey.current) return;
    lastKey.current = key;
    if (phase === 'reveal' && view.result) {
      audio.sfx(view.result.correct ? 'correct' : 'wrong');
      audio.vibrate(view.result.correct ? 60 : [40, 60, 40]);
    }
  }, [phase, view.round, view.result, audio]);

  const answer = async (payload: { choice?: number; value?: string }) => {
    if (pending || view.answered) return;
    setPending(true);
    audio.sfx('submit');
    audio.vibrate(25);
    await send('answer', { round: view.round, ...payload });
    setPending(false);
  };

  if (phase === 'leaderboard') {
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
        <div className="label">Your rank</div>
        <div className="font-display text-8xl font-bold text-violet">#{view.rank ?? '–'}</div>
        <div className="mt-2 text-xl text-muted">{view.score.toLocaleString()} points</div>
      </div>
    );
  }

  if (phase === 'reveal') {
    const r = view.result;
    const correct = !!r?.correct;
    return (
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className={`m-4 flex flex-1 flex-col items-center justify-center rounded-3xl px-6 text-center ${correct ? 'bg-success/15' : 'bg-error/10'}`} data-testid="bb-result">
        {correct ? <Check className="size-20 text-success" /> : <X className="size-20 text-error" />}
        <h2 className="mt-3 text-4xl font-bold">{correct ? 'Correct!' : view.answered ? 'Not quite' : "Time's up"}</h2>
        {correct && <div className="mt-2 font-display text-3xl font-bold text-success">+{r!.points}</div>}
        {!correct && r && <p className="mt-3 text-lg text-muted">Answer: <span className="font-semibold text-ink">{r.correctText}</span></p>}
        <PhoneRankLine rank={view.rank} score={view.score} />
      </motion.div>
    );
  }

  // Question phase
  return (
    <div className="flex flex-1 flex-col gap-4 p-4">
      <div>
        <div className="mb-1 flex justify-between text-xs text-muted">
          <span>Question {view.round}/{view.totalRounds}</span>
          <span>{q.category}</span>
        </div>
        <TimerBar deadline={view.deadline} total={questionTime} offset={offset} color="#8B5CF6" />
      </div>
      <p className="text-center text-lg font-semibold leading-snug">{q.text}</p>

      {view.answered ? (
        <div className="flex flex-1 flex-col items-center justify-center text-center" data-testid="bb-locked">
          <Lock className="size-12 text-violet" />
          <p className="mt-3 text-2xl font-bold">Answer locked</p>
          <p className="mt-1 text-muted">“{view.myAnswerText}”</p>
          <p className="mt-6 text-sm text-muted">Waiting for everyone else…</p>
        </div>
      ) : q.choices ? (
        <div className={`grid flex-1 gap-3 ${q.choices.length > 2 ? 'grid-cols-2' : 'grid-cols-1'}`}>
          {q.choices.map((c, i) => {
            const st = CHOICE_STYLES[i];
            return (
              <button
                key={c}
                disabled={pending}
                onClick={() => answer({ choice: i })}
                className={`flex min-h-24 flex-col items-center justify-center gap-2 rounded-3xl p-3 ${st.bg} ${st.text} font-display text-xl font-semibold shadow-lg transition active:scale-95`}
                data-testid={`choice-${i}`}
              >
                <st.icon className="size-7 fill-current opacity-80" />
                <span className="leading-tight">{c}</span>
              </button>
            );
          })}
        </div>
      ) : (
        <form
          className="flex flex-1 flex-col justify-center gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (value.trim()) void answer({ value: value.trim() });
          }}
        >
          <input
            className="input text-center font-display text-3xl"
            value={value}
            onChange={(e) => setValue(q.type === 'numeric' ? e.target.value.replace(/[^\d.,-]/g, '') : e.target.value)}
            inputMode={q.type === 'numeric' ? 'decimal' : 'text'}
            placeholder={q.type === 'numeric' ? `Number${q.unit ? ` (${q.unit})` : ''}` : 'Your answer'}
            maxLength={60}
            autoFocus
            autoComplete="off"
            data-testid="answer-input"
          />
          <Button type="submit" size="lg" icon={<Send className="size-5" />} disabled={!value.trim()} loading={pending} audioRole="controller" silent data-testid="answer-submit">
            Submit
          </Button>
        </form>
      )}
    </div>
  );
}
