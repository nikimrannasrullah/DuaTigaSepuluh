import { AnimatePresence, motion } from 'framer-motion';
import { Check, Lightbulb, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import type { BrainBattleHostView } from '@dts/shared';
import type { HostGameProps } from '../../types';
import { TimerBar } from '../../../components/TimerBar';
import { Leaderboard } from '../../../components/Leaderboard';
import { Avatar } from '../../../components/Avatar';
import { useMusic } from '../../../audio/useAudio';
import { getAudio } from '../../../audio/AudioManager';
import { CHOICE_STYLES } from './choices';

const DIFF_COLOR = { easy: 'text-success', medium: 'text-warning', hard: 'text-error' } as const;

export function BrainBattleHost({ view, room, offset }: HostGameProps<BrainBattleHostView>) {
  const { phase, question: q, reveal } = view;
  useMusic('knowledge', phase === 'question' ? 'active' : phase === 'reveal' ? 'reveal' : 'leaderboard', 'brain-battle');
  const lastPhase = useRef('');
  const lastAnswered = useRef(0);
  useEffect(() => {
    const key = `${view.round}-${phase}`;
    if (key === lastPhase.current) return;
    lastPhase.current = key;
    const audio = getAudio('host');
    if (phase === 'reveal') audio.sfx(reveal?.results.some((r) => r.correct) ? 'correct' : 'timerEnd');
    if (phase === 'leaderboard') audio.sfx('leaderboard');
  }, [phase, view.round, reveal]);
  useEffect(() => {
    if (view.answeredIds.length > lastAnswered.current) getAudio('host').sfx('submit');
    lastAnswered.current = view.answeredIds.length;
  }, [view.answeredIds.length]);

  const isChoice = !!q.choices;
  const playersById = Object.fromEntries(room.players.map((p) => [p.id, p]));

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="chip bg-purple/20 font-display text-lg text-violet">Question {view.round} / {view.totalRounds}</span>
          <span className="chip bg-white/5 text-muted">{q.category}</span>
          <span className={`chip bg-white/5 capitalize ${DIFF_COLOR[q.difficulty]}`}>{q.difficulty}</span>
        </div>
        {phase === 'question' && (
          <span className="font-display text-xl text-muted" data-testid="answer-progress">
            {view.answeredIds.length} / {view.eligibleCount} answered
          </span>
        )}
      </div>

      <AnimatePresence mode="wait">
        {phase !== 'leaderboard' ? (
          <motion.div key={`q-${view.round}`} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
            <h1 className="text-center text-4xl font-bold leading-tight sm:text-5xl" data-testid="question-text">{q.text}</h1>
            {phase === 'question' && (
              <div className="mx-auto mt-8 max-w-3xl">
                <TimerBar deadline={view.deadline} total={view.questionTime} offset={offset} color="#8B5CF6" ticks large />
              </div>
            )}

            {isChoice ? (
              <div className={`mt-10 grid gap-4 ${q.choices!.length === 2 ? 'sm:grid-cols-2' : 'sm:grid-cols-2'}`}>
                {q.choices!.map((c, i) => {
                  const st = CHOICE_STYLES[i];
                  const correct = reveal && reveal.correctIndex === i;
                  const faded = reveal && !correct;
                  const count = reveal?.distribution?.[i] ?? 0;
                  return (
                    <motion.div
                      key={c}
                      layout
                      className={`relative flex items-center gap-4 overflow-hidden rounded-3xl p-6 ${st.bg} ${st.text} transition ${faded ? 'opacity-30' : ''} ${correct ? 'ring-4 ring-white' : ''}`}
                      animate={correct ? { scale: [1, 1.04, 1] } : {}}
                    >
                      <st.icon className="size-9 shrink-0 fill-current opacity-80" />
                      <span className="flex-1 font-display text-3xl font-semibold">{c}</span>
                      {reveal && <span className="font-display text-3xl font-bold">{count}</span>}
                      {correct && <Check className="size-10" />}
                    </motion.div>
                  );
                })}
              </div>
            ) : (
              <div className="mt-10 text-center">
                {phase === 'question' ? (
                  <p className="text-2xl text-muted">
                    Type your answer on your phone{q.type === 'numeric' ? ' (a number' : ''}
                    {q.type === 'numeric' && q.unit ? ` in ${q.unit}` : ''}
                    {q.type === 'numeric' ? ')' : ''}
                  </p>
                ) : (
                  <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="inline-flex items-center gap-3 rounded-3xl bg-success px-8 py-5 font-display text-4xl font-bold text-bg">
                    <Check className="size-10" /> {reveal?.correctText}
                  </motion.div>
                )}
              </div>
            )}

            {phase === 'question' && (
              <div className="mt-10 flex flex-wrap justify-center gap-2">
                {room.players.map((p) => {
                  const answered = view.answeredIds.includes(p.id);
                  return (
                    <motion.div key={p.id} animate={answered ? { y: [0, -8, 0] } : {}} className={`flex items-center gap-2 rounded-full py-1 pl-1 pr-3 ${answered ? 'bg-success/20' : 'bg-white/5 opacity-50'}`}>
                      <Avatar name={p.nickname} color={p.color} size={28} />
                      <span className="text-sm font-semibold">{p.nickname}</span>
                      {answered && <Check className="size-4 text-success" />}
                    </motion.div>
                  );
                })}
              </div>
            )}

            {phase === 'reveal' && reveal && (
              <div className="mt-8 space-y-5">
                {reveal.explanation && (
                  <div className="card mx-auto flex max-w-3xl items-start gap-3 p-5 text-lg">
                    <Lightbulb className="mt-0.5 size-6 shrink-0 text-yellow" />
                    <p>{reveal.explanation}</p>
                  </div>
                )}
                <div className="flex flex-wrap justify-center gap-2">
                  {reveal.results.map((r) => (
                    <motion.div key={r.playerId} initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className={`flex items-center gap-2 rounded-full py-1 pl-1 pr-3 ${r.correct ? 'bg-success/20' : 'bg-error/15'}`}>
                      <Avatar name={r.nickname} color={playersById[r.playerId]?.color ?? r.color} size={28} />
                      <span className="text-sm font-semibold">{r.nickname}</span>
                      {r.correct ? <span className="text-sm font-bold text-success">+{r.points}</span> : <X className="size-4 text-error" />}
                      {!isChoice && r.answerText && !r.correct && <span className="max-w-32 truncate text-xs text-muted">“{r.answerText}”</span>}
                    </motion.div>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        ) : (
          <motion.div key={`lb-${view.round}`} initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="mx-auto max-w-3xl">
            <h2 className="mb-6 text-center text-4xl font-bold">Leaderboard</h2>
            <Leaderboard entries={view.leaderboard} limit={10} />
            {view.round === view.totalRounds && <p className="mt-6 text-center text-muted">Final results coming up…</p>}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
