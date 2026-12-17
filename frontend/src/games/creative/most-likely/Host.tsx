import { motion } from 'framer-motion';
import { Crown, Vote } from 'lucide-react';
import type { MostLikelyHostView } from '@dts/shared';
import type { HostGameProps } from '../../types';
import { TimerBar } from '../../../components/TimerBar';
import { Avatar } from '../../../components/Avatar';
import { useMusic } from '../../../audio/useAudio';
import { AnsweredChips } from '../../common/RoundScreens';
import { WithScoreboard } from '../../common/RevealBoard';
import { usePhaseSfx } from '../../common/usePhaseSfx';

export function MostLikelyHost({ view, room, offset }: HostGameProps<MostLikelyHostView>) {
  const { phase, tally } = view;
  useMusic('creative', phase === 'vote' ? 'active' : 'reveal', 'most-likely');
  usePhaseSfx(view.round, phase, (p) => (p === 'reveal' ? 'winner' : null));
  const top = Math.max(1, ...(tally ?? []).map((t) => t.votes));
  return (
    <WithScoreboard show={phase === 'reveal'} entries={view.leaderboard} last={view.round === view.totalRounds}>
      <div className="mx-auto max-w-5xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <span className="chip bg-pink/15 font-display text-lg text-pink">Round {view.round} / {view.totalRounds}</span>
          {phase === 'vote' && <span className="font-display text-xl text-muted">{view.votedIds.length} / {view.eligibleCount} voted</span>}
        </div>
        <h1 className="text-center text-5xl font-bold leading-tight" data-testid="ml-prompt">{view.prompt}</h1>
        {phase === 'vote' && (
          <>
            <div className="mx-auto mt-8 max-w-3xl">
              <TimerBar deadline={view.deadline} total={view.voteTime} offset={offset} color="#F472B6" ticks large />
            </div>
            <p className="mt-10 flex items-center justify-center gap-2 text-2xl text-muted"><Vote className="size-7 text-pink" /> Vote secretly on your phone</p>
            <div className="mt-6"><AnsweredChips players={room.players} doneIds={view.votedIds} /></div>
          </>
        )}
        {phase === 'reveal' && tally && (
          <div className="mt-10 space-y-3" data-testid="ml-tally">
            {tally.map((t, i) => {
              const won = view.winnerIds.includes(t.playerId);
              return (
                <motion.div key={t.playerId} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.1 }} className={`flex items-center gap-4 rounded-3xl p-3 ${won ? 'bg-pink/20 ring-2 ring-pink' : 'card'}`}>
                  <div className="relative">
                    {won && <Crown className="absolute -top-5 left-1/2 size-6 -translate-x-1/2 fill-yellow text-yellow" />}
                    <Avatar name={t.nickname} color={t.color} size={44} />
                  </div>
                  <span className="w-40 truncate font-display text-2xl font-bold">{t.nickname}</span>
                  <div className="h-6 flex-1 overflow-hidden rounded-full bg-white/5">
                    <motion.div className="h-full rounded-full" style={{ background: t.color }} initial={{ width: 0 }} animate={{ width: `${(t.votes / top) * 100}%` }} transition={{ delay: 0.3 + i * 0.1 }} />
                  </div>
                  <span className="w-10 text-right font-display text-3xl font-bold">{t.votes}</span>
                  <div className="flex w-36 flex-wrap justify-end gap-0.5">
                    {t.voters.map((v) => <Avatar key={v.playerId} name={v.nickname} color={v.color} size={22} />)}
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </WithScoreboard>
  );
}
