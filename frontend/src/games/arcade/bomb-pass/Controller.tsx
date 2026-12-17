import { motion } from 'framer-motion';
import { ShieldCheck } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { BOMB_WRONG_LOCK_MS, type BombPassPlayerView } from '@dts/shared';
import type { ControllerProps } from '../../types';
import { getAudio } from '../../../audio/AudioManager';
import { useRemaining } from '../../../hooks/useServerClock';
import { PhoneRankLine } from '../../common/RoundScreens';
import { CHOICE_STYLES } from '../../knowledge/brain-battle/choices';

export function BombPassController({ view, sendFast, offset }: ControllerProps<BombPassPlayerView>) {
  const audio = getAudio('controller');
  const locked = useRemaining(view.lockedUntil, offset, 100) > 0;
  const [sentFor, setSentFor] = useState<string | null>(null);
  const qid = view.question?.id ?? null;
  useEffect(() => setSentFor(null), [qid, view.wrongs]);

  const wasHolding = useRef(false);
  useEffect(() => {
    if (view.holding && !wasHolding.current) {
      audio.sfx('timerEnd');
      audio.vibrate([80, 40, 80]);
    }
    wasHolding.current = view.holding;
  }, [view.holding, audio]);
  const lastWrongs = useRef(0);
  useEffect(() => {
    if (view.wrongs > lastWrongs.current) {
      audio.sfx('wrong');
      audio.vibrate([30, 30, 30]);
    }
    lastWrongs.current = view.wrongs;
  }, [view.wrongs, audio]);
  const lastPhase = useRef('');
  useEffect(() => {
    const key = `${view.round}-${view.phase}`;
    if (key === lastPhase.current) return;
    lastPhase.current = key;
    if (view.phase === 'boom') {
      audio.sfx(view.boom?.exploded ? 'explode' : 'correct');
      if (view.boom?.exploded) audio.vibrate([300, 80, 300]);
    }
  }, [view.round, view.phase, view.boom?.exploded, audio]);

  if (view.phase === 'boom' && view.boom) {
    const b = view.boom;
    return (
      <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className={`flex flex-1 flex-col items-center justify-center px-6 text-center ${b.exploded ? 'bg-error/15' : ''}`} data-testid="bp-result">
        <div className="text-8xl">{b.exploded ? '💥' : '😅'}</div>
        <div className="mt-3 text-3xl font-bold">{b.exploded ? 'BOOM! You were holding it' : 'You survived!'}</div>
        {!b.exploded && b.loser && <p className="mt-1 text-muted">{b.loser.nickname} got blown up</p>}
        <div className={`mt-3 font-display text-4xl font-bold ${b.myPoints ? 'text-success' : 'text-muted'}`}>+{b.myPoints}</div>
        <PhoneRankLine rank={view.rank} score={view.score} />
      </motion.div>
    );
  }

  if (!view.holding || !view.question) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
        <ShieldCheck className="size-16 text-success" />
        <p className="mt-3 text-2xl font-bold">You’re safe… for now</p>
        <p className="mt-1 text-lg text-muted">{view.holderName ?? 'Someone'} has the bomb 💣</p>
        <p className="mt-8 text-sm text-muted">Be ready, it could come to you next!</p>
      </div>
    );
  }

  const q = view.question;
  return (
    <motion.div initial={{ backgroundColor: 'rgba(248,113,113,0.35)' }} animate={{ backgroundColor: 'rgba(248,113,113,0.12)' }} className="flex flex-1 flex-col gap-4 p-4" data-testid="bp-holding">
      <div className="text-center">
        <motion.div animate={{ rotate: [-8, 8] }} transition={{ duration: 0.18, repeat: Infinity, repeatType: 'mirror' }} className="inline-block text-6xl">💣</motion.div>
        <div className="font-display text-2xl font-bold text-error">You have the bomb!</div>
        <div className="text-sm text-muted">Answer right to pass it on</div>
      </div>
      <p className="text-center text-2xl font-bold leading-snug" data-testid="bp-question">{q.text}</p>
      <div className="relative grid flex-1 grid-cols-1 gap-3">
        {q.choices.map((c, i) => {
          const st = CHOICE_STYLES[i];
          return (
            <button
              key={`${q.id}-${i}`}
              disabled={locked || sentFor === q.id}
              onClick={() => {
                setSentFor(q.id);
                audio.vibrate(20);
                sendFast('answer', { id: q.id, choice: i });
              }}
              className={`flex min-h-16 items-center gap-3 rounded-3xl px-4 text-left ${st.bg} ${st.text} font-display text-xl font-semibold shadow-lg transition active:scale-95 disabled:opacity-40`}
              data-testid={`bp-choice-${i}`}
            >
              <st.icon className="size-6 shrink-0 fill-current opacity-80" />
              {c}
            </button>
          );
        })}
        {locked && (
          <div className="absolute inset-0 flex items-center justify-center rounded-3xl bg-bg/70 text-center">
            <div>
              <div className="font-display text-3xl font-bold text-error">Wrong!</div>
              <div className="text-muted">New question in {Math.ceil(BOMB_WRONG_LOCK_MS / 1000)}s…</div>
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
}
