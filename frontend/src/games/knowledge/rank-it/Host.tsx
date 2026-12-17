import { motion } from 'framer-motion';
import { ArrowDown, Star } from 'lucide-react';
import type { RankItHostView } from '@dts/shared';
import type { HostGameProps } from '../../types';
import { TimerBar } from '../../../components/TimerBar';
import { Avatar } from '../../../components/Avatar';
import { useMusic } from '../../../audio/useAudio';
import { AnsweredChips } from '../../common/RoundScreens';
import { WithScoreboard } from '../../common/RevealBoard';
import { usePhaseSfx } from '../../common/usePhaseSfx';

export function RankItHost({ view, room, offset }: HostGameProps<RankItHostView>) {
  const { phase, reveal } = view;
  useMusic('knowledge', phase === 'question' ? 'active' : 'reveal', 'rank-it');
  usePhaseSfx(view.round, phase, (p) => (p === 'reveal' ? (reveal?.results.some((r) => r.perfect) ? 'correct' : 'score') : null));
  return (
    <WithScoreboard show={phase === 'reveal'} entries={view.leaderboard} last={view.round === view.totalRounds}>
      <div className="mx-auto max-w-5xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <span className="chip bg-purple/20 font-display text-lg text-violet">Round {view.round} / {view.totalRounds}</span>
          {phase === 'question' && <span className="font-display text-xl text-muted">{view.answeredIds.length} / {view.eligibleCount} locked in</span>}
        </div>
        <h1 className="text-center text-5xl font-bold" data-testid="ri-prompt">{view.prompt}</h1>
        {phase === 'question' && (
          <>
            <div className="mx-auto mt-8 max-w-3xl">
              <TimerBar deadline={view.deadline} total={view.questionTime} offset={offset} color="#8B5CF6" ticks large />
            </div>
            <div className="mt-10 grid gap-4 sm:grid-cols-2">
              {view.items.map((it, i) => (
                <motion.div key={`${view.round}-${it}`} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.08 }} className="card p-7 text-center font-display text-4xl font-semibold">
                  {it}
                </motion.div>
              ))}
            </div>
            <div className="mt-8"><AnsweredChips players={room.players} doneIds={view.answeredIds} /></div>
          </>
        )}
        {reveal && (
          <div className="mt-8 grid gap-8 md:grid-cols-[3fr_2fr]">
            <div>
              <div className="label mb-2">{view.ends[0]}</div>
              <ol className="space-y-2" data-testid="ri-order">
                {reveal.order.map((idx, place) => (
                  <motion.li key={idx} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: place * 0.35 }} className="card flex items-center gap-4 p-4">
                    <span className="w-10 text-center font-display text-3xl font-bold text-violet">{place + 1}</span>
                    <span className="flex-1 font-display text-2xl font-semibold">{view.items[idx]}</span>
                    <span className="text-lg text-muted">{reveal.values[idx]}</span>
                  </motion.li>
                ))}
              </ol>
              <div className="label mt-2 flex items-center gap-1"><ArrowDown className="size-4" /> {view.ends[1]}</div>
            </div>
            <ul className="space-y-2">
              {reveal.results.slice(0, 8).map((r) => (
                <li key={r.playerId} className="flex items-center gap-3">
                  <Avatar name={r.nickname} color={r.color} size={32} />
                  <span className="flex-1 truncate font-semibold">{r.nickname}</span>
                  {r.perfect && <Star className="size-5 fill-yellow text-yellow" />}
                  <span className="text-muted">{r.correctPlaces}/4</span>
                  <span className="w-16 text-right font-bold text-success">+{r.points}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </WithScoreboard>
  );
}
