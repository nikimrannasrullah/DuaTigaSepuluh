import { motion } from 'framer-motion';
import { Hand, Trophy } from 'lucide-react';
import { useEffect, useRef } from 'react';
import type { TapFrenzyHostView } from '@dts/shared';
import type { HostGameProps } from '../../types';
import { TimerBar } from '../../../components/TimerBar';
import { Avatar } from '../../../components/Avatar';
import { useMusic } from '../../../audio/useAudio';
import { getAudio } from '../../../audio/AudioManager';
import { useRemaining } from '../../../hooks/useServerClock';
import { HostRoundLeaderboard } from '../../common/RoundScreens';

export const MODE_LABEL = { tap: 'Tap anywhere!', alternate: 'Left, Right, Left, Right!' } as const;

export function TapFrenzyHost({ view, offset }: HostGameProps<TapFrenzyHostView>) {
  const { phase } = view;
  useMusic('arcade', phase === 'tapping' || phase === 'ready' ? 'active' : phase === 'results' ? 'reveal' : 'leaderboard', 'tap-frenzy');
  const last = useRef('');
  useEffect(() => {
    const key = `${view.round}-${phase}`;
    if (key === last.current) return;
    last.current = key;
    const audio = getAudio('host');
    if (phase === 'tapping') audio.sfx('go');
    if (phase === 'results') audio.sfx('timerEnd');
    if (phase === 'leaderboard') audio.sfx('leaderboard');
  }, [phase, view.round]);
  const count = Math.ceil(useRemaining(phase === 'ready' ? view.deadline : null, offset, 100) / 1000);

  if (phase === 'leaderboard') return <HostRoundLeaderboard entries={view.leaderboard} last={view.round === view.totalRounds} />;
  const top = view.live[0]?.taps || 1;
  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-6 flex items-center justify-between">
        <span className="chip bg-cyan/15 font-display text-lg text-cyan">Round {view.round} / {view.totalRounds}</span>
        <span className="chip bg-white/5 font-display text-lg">{view.mode === 'alternate' ? 'Left Right round' : 'Tap round'}</span>
      </div>
      {phase === 'ready' && (
        <div className="py-16 text-center" data-testid="tf-ready">
          <Hand className="mx-auto size-16 text-cyan" />
          <h1 className="mt-4 text-5xl font-bold">{MODE_LABEL[view.mode]}</h1>
          <motion.div key={count} initial={{ scale: 1.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="mt-8 font-display text-9xl font-bold text-yellow">{count > 0 ? count : 'GO!'}</motion.div>
        </div>
      )}
      {phase === 'tapping' && (
        <div data-testid="tf-tapping">
          <TimerBar deadline={view.deadline} total={view.roundTime} offset={offset} color="#22D3EE" ticks large />
          <h1 className="mt-6 text-center text-5xl font-bold text-cyan">{MODE_LABEL[view.mode]}</h1>
          <ul className="mt-8 space-y-2">
            {view.live.slice(0, 12).map((l) => (
              <li key={l.playerId} className="flex items-center gap-3">
                <Avatar name={l.nickname} color={l.color} size={32} />
                <span className="w-32 truncate font-semibold">{l.nickname}</span>
                <div className="h-7 flex-1 overflow-hidden rounded-full bg-white/5">
                  <motion.div className="h-full rounded-full" style={{ background: l.color }} animate={{ width: `${Math.max(3, (l.taps / top) * 100)}%` }} transition={{ type: 'spring', stiffness: 200, damping: 25 }} />
                </div>
                <span className="w-14 text-right font-display text-2xl font-bold tabular-nums">{l.taps}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {phase === 'results' && view.results && (
        <div data-testid="tf-results">
          <h1 className="mb-6 text-center text-4xl font-bold">Round results</h1>
          <ul className="mx-auto max-w-3xl space-y-2">
            {view.results.slice(0, 10).map((r, i) => (
              <motion.li key={r.playerId} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.06 }} className="card flex items-center gap-3 p-3">
                <span className="w-8 text-center font-display text-2xl font-bold text-muted">{r.place === 1 ? <Trophy className="mx-auto size-6 text-yellow" /> : r.place}</span>
                <Avatar name={r.nickname} color={r.color} size={32} />
                <span className="flex-1 truncate font-semibold">{r.nickname}</span>
                <span className="font-display text-2xl font-bold tabular-nums">{r.taps} taps</span>
                <span className="w-20 text-right font-bold text-success">+{r.points}</span>
              </motion.li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
