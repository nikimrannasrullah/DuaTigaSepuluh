import { motion } from 'framer-motion';
import { Lightbulb, Target } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { formatNumber, isYearQuestion, type ClosestWinsHostView } from '@dts/shared';
import type { HostGameProps } from '../../types';
import { TimerBar } from '../../../components/TimerBar';
import { Avatar } from '../../../components/Avatar';
import { useMusic } from '../../../audio/useAudio';
import { getAudio } from '../../../audio/AudioManager';
import { AnsweredChips, HostRoundLeaderboard, RevealScoreboardColumn } from '../../common/RoundScreens';

/** Thousands separators, except for years (1939, not 1,939). */
export const fmt = (n: number, year = false) => formatNumber(n, { year });

export function ClosestWinsHost({ view, room, offset }: HostGameProps<ClosestWinsHostView>) {
  const { phase, question: q, reveal } = view;
  useMusic('knowledge', phase === 'question' ? 'active' : phase === 'reveal' ? 'reveal' : 'leaderboard', 'closest-wins');
  const last = useRef('');
  useEffect(() => {
    const key = `${view.round}-${phase}`;
    if (key === last.current) return;
    last.current = key;
    if (phase === 'reveal') getAudio('host').sfx('correct');
    if (phase === 'leaderboard') getAudio('host').sfx('leaderboard');
  }, [phase, view.round]);

  if (phase === 'leaderboard') return <HostRoundLeaderboard entries={view.leaderboard} last={view.round === view.totalRounds} />;

  const year = isYearQuestion(q.text, q.unit);
  const max = reveal ? Math.max(...reveal.results.map((r) => r.diff), 1) : 1;
  return (
    <div className={`mx-auto ${phase === 'reveal' ? 'max-w-7xl' : 'max-w-5xl'}`}>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="chip bg-purple/20 font-display text-lg text-violet">Question {view.round} / {view.totalRounds}</span>
          <span className="chip bg-white/5 text-muted">{q.category}</span>
        </div>
        {phase === 'question' && <span className="font-display text-xl text-muted">{view.answeredIds.length} / {view.eligibleCount} locked in</span>}
      </div>
      <h1 className="text-center text-4xl font-bold leading-tight sm:text-5xl" data-testid="cw-question">{q.text}</h1>
      {phase === 'question' ? (
        <>
          <div className="mx-auto mt-8 max-w-3xl">
            <TimerBar deadline={view.deadline} total={view.questionTime} offset={offset} color="#8B5CF6" ticks large />
          </div>
          <p className="mt-8 text-center text-2xl text-muted">Type your best guess{q.unit ? ` in ${q.unit}` : ''} on your phone</p>
          <div className="mt-8">
            <AnsweredChips players={room.players} doneIds={view.answeredIds} />
          </div>
        </>
      ) : (
        reveal && (
          <div className="mt-8">
            <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="mx-auto flex w-fit items-center gap-3 rounded-3xl bg-success px-8 py-4 font-display text-5xl font-bold text-bg" data-testid="cw-answer">
              <Target className="size-10" /> {fmt(reveal.answer, year)} {q.unit}
            </motion.div>
            {reveal.explanation && (
              <p className="mx-auto mt-4 flex max-w-3xl items-start justify-center gap-2 text-lg text-muted">
                <Lightbulb className="mt-1 size-5 shrink-0 text-yellow" /> {reveal.explanation}
              </p>
            )}
            <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
            <ul className="space-y-2">
              {reveal.results.slice(0, 10).map((r, i) => (
                <motion.li key={r.playerId} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.08 }} className="card flex items-center gap-3 p-3">
                  <span className="w-8 text-center font-display text-2xl font-bold text-muted">{r.place}</span>
                  <Avatar name={r.nickname} color={r.color} size={32} />
                  <span className="w-36 truncate font-semibold">{r.nickname}</span>
                  <span className="w-32 text-right font-display text-xl font-bold tabular-nums">{fmt(r.guess, year)}</span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/5">
                    <div className="h-full rounded-full bg-cyan" style={{ width: `${Math.max(4, 100 - (r.diff / max) * 96)}%` }} />
                  </div>
                  <span className="w-20 text-right text-sm text-muted">{r.exact ? '🎯 exact' : `±${fmt(r.diff)}`}</span>
                  <span className="w-16 text-right font-bold text-success">+{r.points}</span>
                </motion.li>
              ))}
              {reveal.results.length === 0 && <p className="text-center text-muted">Nobody guessed this time.</p>}
            </ul>
            <RevealScoreboardColumn entries={view.leaderboard} last={view.round === view.totalRounds} />
            </div>
          </div>
        )
      )}
    </div>
  );
}
