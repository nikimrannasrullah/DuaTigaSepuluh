import { motion } from 'framer-motion';
import { CheckCircle2, Drama } from 'lucide-react';
import type { BluffItHostView } from '@dts/shared';
import type { HostGameProps } from '../../types';
import { TimerBar } from '../../../components/TimerBar';
import { Avatar } from '../../../components/Avatar';
import { useMusic } from '../../../audio/useAudio';
import { AnsweredChips } from '../../common/RoundScreens';
import { WithScoreboard } from '../../common/RevealBoard';
import { usePhaseSfx } from '../../common/usePhaseSfx';
import { Fact } from './Fact';

export function BluffItHost({ view, room, offset }: HostGameProps<BluffItHostView>) {
  const { phase, reveal } = view;
  useMusic('creative', phase === 'reveal' ? 'reveal' : 'active', 'bluff-it');
  usePhaseSfx(view.round, phase, (p) => (p === 'pick' ? 'timerEnd' : p === 'reveal' ? 'score' : null));
  return (
    <WithScoreboard show={phase === 'reveal'} entries={view.leaderboard} last={view.round === view.totalRounds}>
      <div className="mx-auto max-w-5xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <span className="chip bg-pink/15 font-display text-lg text-pink">Round {view.round} / {view.totalRounds}</span>
          <span className="font-display text-xl text-muted">
            {phase === 'write' && `${view.submittedIds.length} / ${view.eligibleCount} bluffs in`}
            {phase === 'pick' && `${view.pickedIds.length} / ${view.eligibleCount} picked`}
          </span>
        </div>
        <Fact text={view.fact} fill={reveal?.truth} className="text-center text-4xl font-bold leading-snug sm:text-5xl" />
        {phase !== 'reveal' && (
          <div className="mx-auto mt-8 max-w-3xl">
            <TimerBar deadline={view.deadline} total={phase === 'write' ? view.writeTime : view.voteTime} offset={offset} color="#F472B6" ticks large />
          </div>
        )}
        {phase === 'write' && (
          <div className="mt-10 text-center">
            <p className="mb-6 flex items-center justify-center gap-2 text-2xl text-muted"><Drama className="size-7 text-pink" /> Write a fake answer that sounds real…</p>
            <AnsweredChips players={room.players} doneIds={view.submittedIds} />
          </div>
        )}
        {phase === 'pick' && view.options && (
          <div className="mt-10">
            <p className="mb-4 text-center text-2xl text-muted">Which one is true? Pick on your phone.</p>
            <div className="grid gap-3 sm:grid-cols-2" data-testid="bi-options">
              {view.options.map((o, i) => (
                <motion.div key={o.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }} className="card p-5 text-center font-display text-3xl font-semibold">
                  {o.text}
                </motion.div>
              ))}
            </div>
            <div className="mt-6"><AnsweredChips players={room.players} doneIds={view.pickedIds} /></div>
          </div>
        )}
        {reveal && (
          <div className="mt-8 grid gap-3 sm:grid-cols-2" data-testid="bi-reveal">
            {reveal.options.map((o, i) => (
              <motion.div key={o.id} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.15 }} className={`rounded-3xl p-4 ${o.truth ? 'bg-success/20 ring-4 ring-success' : 'card'}`}>
                <div className="flex items-center gap-2 font-display text-2xl font-bold">
                  {o.truth && <CheckCircle2 className="size-7 text-success" />}
                  <span className="flex-1">{o.text}</span>
                  <span className="text-sm font-normal text-muted">{o.truth ? 'THE TRUTH' : `by ${o.authors.map((a) => a.nickname).join(' & ')}`}</span>
                </div>
                {o.pickedBy.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {o.pickedBy.map((p) => (
                      <span key={p.playerId} className="flex items-center gap-1 rounded-full bg-white/5 py-0.5 pl-0.5 pr-2 text-sm">
                        <Avatar name={p.nickname} color={p.color} size={20} /> {p.nickname}
                      </span>
                    ))}
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </WithScoreboard>
  );
}
