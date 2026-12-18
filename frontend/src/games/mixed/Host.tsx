import { AnimatePresence, motion } from 'framer-motion';
import { Shuffle } from 'lucide-react';
import { COLLECTIONS, type MixedHostView } from '@dts/shared';
import type { HostGameProps } from '../types';
import { GAME_UI } from '../registry';
import { THEMES } from '../../collections/themes';
import { useMusic } from '../../audio/useAudio';
import { useRemaining } from '../../hooks/useServerClock';
import { Spinner } from '../../components/Feedback';
import { RevealScoreboardColumn } from '../common/RoundScreens';
import { usePhaseSfx } from '../common/usePhaseSfx';
import { useInnerRoom, withMixRound } from './common';

export function MixedHost({ view, room, offset, action, onEvent }: HostGameProps<MixedHostView>) {
  const next = view.next;
  const UI = GAME_UI[next.id];
  const innerRoom = useInnerRoom(room, next.id);
  const t = THEMES[next.collection];
  usePhaseSfx(view.round, view.phase, (p) => (p === 'intro' ? 'levelComplete' : null));

  if (view.phase === 'intro') return <NextUp view={view} offset={offset} />;
  if (!UI || !view.inner) return <Spinner label={`Loading ${next.name}…`} />;
  const inner = withMixRound(view.inner, view.round, view.totalRounds).view;
  return (
    <div>
      <div className="mx-auto mb-4 flex max-w-7xl items-center justify-center gap-2 text-sm text-muted" data-testid="mixed-band">
        <Shuffle className="size-4 text-yellow" /> Mixed Mode · <span className={`font-semibold ${t.text}`}>{next.name}</span>
      </div>
      <UI.Host key={view.round} view={inner} room={innerRoom} offset={offset} action={action} onEvent={onEvent} />
    </div>
  );
}

function NextUp({ view, offset }: { view: MixedHostView; offset: number }) {
  const next = view.next;
  const t = THEMES[next.collection];
  const secs = Math.ceil(useRemaining(view.introEndsAt, offset, 200) / 1000);
  const anyScores = view.leaderboard.some((e) => e.score > 0);
  useMusic(t.music, 'lobby', 'mixed-intro');
  return (
    <div className={`mx-auto grid max-w-7xl gap-8 ${anyScores ? 'xl:grid-cols-[minmax(0,1fr)_340px]' : 'max-w-4xl'}`}>
      <AnimatePresence mode="wait">
        <motion.div key={view.round} initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} className="card relative overflow-hidden p-10 text-center" data-testid="mixed-next-up">
          <div className={`absolute inset-0 bg-gradient-to-br ${t.gradient} opacity-15`} />
          <div className="relative">
            <div className="chip mx-auto bg-white/10 font-display text-lg">
              <Shuffle className="size-4 text-yellow" /> Round {view.round} of {view.totalRounds}
            </div>
            <div className="mt-8 label">Next up</div>
            <motion.div initial={{ rotateX: 90, opacity: 0 }} animate={{ rotateX: 0, opacity: 1 }} transition={{ delay: 0.25, type: 'spring', stiffness: 160, damping: 14 }} className="mt-2 flex items-center justify-center gap-4">
              <span className={`inline-flex size-16 items-center justify-center rounded-3xl bg-gradient-to-br ${t.gradient}`}>
                <t.icon className="size-9 text-bg" />
              </span>
              <h1 className="font-display text-6xl font-bold sm:text-7xl" data-testid="mixed-next-name">{next.name}</h1>
            </motion.div>
            <div className={`mt-3 text-lg font-semibold ${t.text}`}>{COLLECTIONS[next.collection].name} · {next.tagline}</div>
            <ol className="mx-auto mt-8 max-w-2xl space-y-3 text-left">
              {next.instructions.map((l, i) => (
                <li key={l} className="flex gap-3 rounded-2xl bg-white/5 p-4 text-lg">
                  <span className={`font-display text-2xl font-bold ${t.text}`}>{i + 1}</span>
                  <span>{l}</span>
                </li>
              ))}
            </ol>
            <div className="mt-8 font-display text-2xl text-muted">Starting in <span className="font-bold text-ink tabular-nums">{Math.max(0, secs)}</span></div>
          </div>
        </motion.div>
      </AnimatePresence>
      {anyScores && (
        <div className="self-start">
          <RevealScoreboardColumn entries={view.leaderboard} limit={8} />
        </div>
      )}
    </div>
  );
}
