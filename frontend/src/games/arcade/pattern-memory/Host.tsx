import { motion } from 'framer-motion';
import { Check, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import type { PatternMemoryHostView } from '@dts/shared';
import type { HostGameProps } from '../../types';
import { TimerBar } from '../../../components/TimerBar';
import { Avatar } from '../../../components/Avatar';
import { useMusic } from '../../../audio/useAudio';
import { getAudio } from '../../../audio/AudioManager';
import { HostRoundLeaderboard } from '../../common/RoundScreens';
import { Pads, usePlayback } from './Pads';

export function PatternMemoryHost({ view, room, offset }: HostGameProps<PatternMemoryHostView>) {
  const { phase } = view;
  useMusic('arcade', phase === 'show' || phase === 'input' ? 'active' : phase === 'results' ? 'reveal' : 'leaderboard', 'pattern-memory');
  const lit = usePlayback(view.sequence, view.showStartsAt, view.stepMs, offset, phase === 'show');
  const lastLit = useRef<number | null>(null);
  useEffect(() => {
    if (lit !== null && lit !== lastLit.current) getAudio('host').sfx('tick');
    lastLit.current = lit;
  }, [lit]);
  const last = useRef('');
  useEffect(() => {
    const key = `${view.round}-${phase}`;
    if (key === last.current) return;
    last.current = key;
    if (phase === 'input') getAudio('host').sfx('go');
    if (phase === 'results') getAudio('host').sfx('levelComplete');
    if (phase === 'leaderboard') getAudio('host').sfx('leaderboard');
  }, [phase, view.round]);

  if (phase === 'leaderboard') return <HostRoundLeaderboard entries={view.leaderboard} last={view.round === view.totalRounds} />;
  const byId = Object.fromEntries(view.progress.map((p) => [p.playerId, p]));
  return (
    <div className="mx-auto grid max-w-6xl items-start gap-8 lg:grid-cols-[1fr_360px]">
      <div>
        <div className="mb-4 flex items-center justify-between">
          <span className="chip bg-cyan/15 font-display text-lg text-cyan">Round {view.round} / {view.totalRounds}</span>
          <span className="chip bg-white/5 font-display text-lg">{view.length} steps</span>
        </div>
        <h1 className="mb-6 text-center text-4xl font-bold" data-testid="pm-title">
          {phase === 'show' ? 'Watch the pattern…' : phase === 'input' ? 'Repeat it on your phone!' : 'Round results'}
        </h1>
        <Pads lit={lit} large />
        {phase === 'input' && (
          <div className="mx-auto mt-6 max-w-xl">
            <TimerBar deadline={view.deadline} total={view.length * 0.9 + 4} offset={offset} color="#22D3EE" />
          </div>
        )}
      </div>
      <aside className="card p-5">
        <div className="label mb-3">Players</div>
        <ul className="space-y-2">
          {(phase === 'results' && view.results ? view.results.map((r) => ({ id: r.playerId, name: r.nickname, color: r.color, progress: r.progress, completed: r.completed, failed: !r.completed, points: r.points as number | null })) : room.players.map((p) => ({ id: p.id, name: p.nickname, color: p.color, progress: byId[p.id]?.progress ?? 0, completed: !!byId[p.id]?.completed, failed: !!byId[p.id]?.failed, points: null as number | null }))).map((r) => (
            <motion.li key={r.id} layout className="flex items-center gap-2.5">
              <Avatar name={r.name} color={r.color} size={28} />
              <span className="flex-1 truncate font-semibold">{r.name}</span>
              <span className="text-sm tabular-nums text-muted">{r.progress}/{view.length}</span>
              {r.completed ? <Check className="size-5 text-success" /> : r.failed && phase !== 'show' ? <X className="size-5 text-error" /> : <span className="size-5" />}
              {r.points !== null && <span className="w-14 text-right font-bold text-success">+{r.points}</span>}
            </motion.li>
          ))}
        </ul>
      </aside>
    </div>
  );
}
