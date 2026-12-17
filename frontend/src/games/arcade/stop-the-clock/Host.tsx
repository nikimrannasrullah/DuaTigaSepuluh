import { motion } from 'framer-motion';
import { Target, Timer, Trophy } from 'lucide-react';
import type { StopClockHostView } from '@dts/shared';
import type { HostGameProps } from '../../types';
import { Avatar } from '../../../components/Avatar';
import { useMusic } from '../../../audio/useAudio';
import { useRemaining } from '../../../hooks/useServerClock';
import { AnsweredChips } from '../../common/RoundScreens';
import { WithScoreboard } from '../../common/RevealBoard';
import { usePhaseSfx } from '../../common/usePhaseSfx';
import { RunningClock, secs } from './Clock';

export function StopTheClockHost({ view, room, offset }: HostGameProps<StopClockHostView>) {
  const { phase } = view;
  useMusic('arcade', phase === 'results' ? 'reveal' : 'active', 'stop-the-clock');
  usePhaseSfx(view.round, phase, (p) => (p === 'running' ? 'go' : p === 'results' ? 'timerEnd' : null));
  const count = Math.ceil(useRemaining(phase === 'ready' ? view.deadline : null, offset, 100) / 1000);
  return (
    <WithScoreboard show={phase === 'results'} entries={view.leaderboard} last={view.round === view.totalRounds}>
      <div className="mx-auto max-w-5xl">
        <div className="mb-6 flex items-center justify-between">
          <span className="chip bg-cyan/15 font-display text-lg text-cyan">Round {view.round} / {view.totalRounds}</span>
          <span className="chip bg-white/5 font-display text-lg"><Target className="size-5" /> Target {secs(view.targetMs)} s</span>
        </div>
        {phase === 'ready' && (
          <div className="py-12 text-center" data-testid="sc-ready">
            <Timer className="mx-auto size-16 text-cyan" />
            <p className="mt-4 text-3xl text-muted">Stop the clock at exactly</p>
            <div className="font-display text-9xl font-bold text-yellow">{secs(view.targetMs)}<span className="text-5xl"> s</span></div>
            <p className="mt-6 text-2xl text-muted">Starting in {Math.max(1, count)}…</p>
          </div>
        )}
        {phase === 'running' && (
          <div className="py-10 text-center" data-testid="sc-running">
            <RunningClock startedAt={view.startedAt} offset={offset} visibleMs={view.visibleMs} className="text-[10rem] leading-none text-cyan" />
            <p className="mt-6 text-3xl font-bold">Keep counting… stop at {secs(view.targetMs)} s!</p>
            <div className="mt-10"><AnsweredChips players={room.players} doneIds={view.stoppedIds} /></div>
          </div>
        )}
        {phase === 'results' && view.results && (
          <div data-testid="sc-results">
            <h1 className="mb-6 text-center text-4xl font-bold">Target: {secs(view.targetMs)} s</h1>
            <ul className="mx-auto max-w-3xl space-y-2">
              {view.results.slice(0, 10).map((r, i) => (
                <motion.li key={r.playerId} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.08 }} className="card flex items-center gap-3 p-3">
                  <span className="w-8 text-center font-display text-2xl font-bold text-muted">{r.place === 1 ? <Trophy className="mx-auto size-6 text-yellow" /> : (r.place ?? '–')}</span>
                  <Avatar name={r.nickname} color={r.color} size={32} />
                  <span className="flex-1 truncate font-semibold">{r.nickname}</span>
                  <span className="font-display text-2xl font-bold tabular-nums">{r.stoppedMs !== null ? `${secs(r.stoppedMs)} s` : 'No stop'}</span>
                  <span className="w-24 text-right text-muted">{r.offMs !== null ? (r.offMs <= 20 ? 'PERFECT' : `${secs(r.offMs)} off`) : ''}</span>
                  <span className="w-16 text-right font-bold text-success">+{r.points}</span>
                </motion.li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </WithScoreboard>
  );
}
