import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, Timer, Zap } from 'lucide-react';
import { useEffect, useRef } from 'react';
import type { ReactionHostView } from '@dts/shared';
import type { HostGameProps } from '../../types';
import { Leaderboard } from '../../../components/Leaderboard';
import { Avatar } from '../../../components/Avatar';
import { useMusic } from '../../../audio/useAudio';
import { getAudio } from '../../../audio/AudioManager';

export function ReactionHost({ view, room }: HostGameProps<ReactionHostView>) {
  const { phase } = view;
  useMusic('arcade', phase === 'ready' || phase === 'go' ? 'active' : phase === 'results' ? 'reveal' : 'leaderboard', 'reaction-rush');
  const last = useRef('');
  const falseCount = useRef(0);
  useEffect(() => {
    const key = `${view.round}-${phase}`;
    if (key !== last.current) {
      last.current = key;
      const audio = getAudio('host');
      if (phase === 'go') audio.sfx('go');
      if (phase === 'results') audio.sfx('score');
      if (phase === 'leaderboard') audio.sfx('leaderboard');
      if (phase === 'ready') falseCount.current = 0;
    }
  }, [phase, view.round]);
  useEffect(() => {
    if (view.falseStartIds.length > falseCount.current) getAudio('host').sfx('falseStart');
    falseCount.current = view.falseStartIds.length;
  }, [view.falseStartIds.length]);

  if (phase === 'leaderboard') {
    return (
      <div className="mx-auto max-w-3xl">
        <h2 className="mb-6 text-center text-4xl font-bold">Leaderboard</h2>
        <Leaderboard entries={view.leaderboard} limit={10} />
        <p className="mt-6 text-center text-muted">{view.round >= view.totalRounds ? 'Final results coming up…' : `Round ${view.round + 1} next…`}</p>
      </div>
    );
  }

  const byId = Object.fromEntries(room.players.map((p) => [p.id, p]));

  if (phase === 'results' && view.results) {
    return (
      <div className="mx-auto max-w-4xl">
        <div className="mb-6 text-center">
          <span className="chip bg-cyan/15 font-display text-lg text-cyan">Round {view.round} / {view.totalRounds}</span>
          <h2 className="mt-3 text-5xl font-bold">Results</h2>
        </div>
        <ol className="space-y-2">
          {view.results.map((r, i) => (
            <motion.li key={r.playerId} initial={{ x: -40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: i * 0.06 }} className={`flex items-center gap-4 rounded-2xl px-5 py-3 ${r.falseStart ? 'bg-error/10' : r.rank === 1 ? 'bg-yellow/15 ring-2 ring-yellow' : 'bg-white/5'}`}>
              <span className="w-8 text-center font-display text-2xl font-bold text-muted">{r.rank ?? '–'}</span>
              <Avatar name={r.nickname} color={r.color} size={40} />
              <span className="flex-1 truncate text-xl font-semibold">{r.nickname}</span>
              {r.falseStart ? (
                <span className="inline-flex items-center gap-1.5 font-semibold text-error"><AlertTriangle className="size-5" /> False start</span>
              ) : r.timeMs !== null ? (
                <span className="inline-flex items-center gap-1.5 font-display text-2xl font-bold tabular-nums text-cyan"><Timer className="size-5" /> {r.timeMs} ms</span>
              ) : (
                <span className="text-muted">No tap</span>
              )}
              <span className={`w-20 text-right font-display text-xl font-bold ${r.points > 0 ? 'text-success' : r.points < 0 ? 'text-error' : 'text-muted'}`}>{r.points > 0 ? `+${r.points}` : r.points}</span>
            </motion.li>
          ))}
        </ol>
      </div>
    );
  }

  const go = phase === 'go';
  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-6 flex items-center justify-between">
        <span className="chip bg-cyan/15 font-display text-lg text-cyan">Round {view.round} / {view.totalRounds}</span>
        <span className="font-display text-xl text-muted">{view.tappedIds.length + view.falseStartIds.length} / {view.eligibleCount} tapped</span>
      </div>
      <AnimatePresence mode="wait">
        <motion.div
          key={go ? 'go' : 'wait'}
          initial={{ scale: go ? 0.9 : 1, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: go ? 0.08 : 0.25 }}
          className={`flex h-[52vh] flex-col items-center justify-center rounded-[2.5rem] ${go ? 'bg-success shadow-[0_0_120px_-10px_rgb(34_197_94/0.8)]' : 'bg-gradient-to-br from-[#3B0D1E] to-[#1E1033]'}`}
          data-testid={go ? 'rr-go' : 'rr-wait'}
        >
          {go ? (
            <>
              <Zap className="size-28 fill-bg text-bg" />
              <div className="font-display text-9xl font-bold text-bg">TAP!</div>
            </>
          ) : (
            <>
              <motion.div animate={{ scale: [1, 1.08, 1] }} transition={{ repeat: Infinity, duration: 1.2 }} className="size-28 rounded-full bg-error/80 shadow-[0_0_80px_rgb(248_113_113/0.6)]" />
              <div className="mt-8 font-display text-6xl font-bold text-error">Wait for green…</div>
            </>
          )}
        </motion.div>
      </AnimatePresence>
      <div className="mt-8 flex flex-wrap justify-center gap-2">
        {room.players.map((p) => {
          const tapped = view.tappedIds.includes(p.id);
          const fs = view.falseStartIds.includes(p.id);
          return (
            <div key={p.id} className={`flex items-center gap-2 rounded-full py-1 pl-1 pr-3 ${fs ? 'bg-error/20' : tapped ? 'bg-success/20' : 'bg-white/5'} ${byId[p.id]?.connected ? '' : 'opacity-40'}`}>
              <Avatar name={p.nickname} color={p.color} size={28} />
              <span className="text-sm font-semibold">{p.nickname}</span>
              {fs && <AlertTriangle className="size-4 text-error" />}
              {tapped && <Zap className="size-4 text-success" />}
            </div>
          );
        })}
      </div>
    </div>
  );
}
