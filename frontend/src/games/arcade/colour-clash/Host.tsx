import { motion } from 'framer-motion';
import { Palette, Trophy } from 'lucide-react';
import { CLASH_COLOURS, type ColourClashHostView } from '@dts/shared';
import type { HostGameProps } from '../../types';
import { TimerBar } from '../../../components/TimerBar';
import { Avatar } from '../../../components/Avatar';
import { useMusic } from '../../../audio/useAudio';
import { useRemaining } from '../../../hooks/useServerClock';
import { WithScoreboard } from '../../common/RevealBoard';
import { usePhaseSfx } from '../../common/usePhaseSfx';
import { ClashWord, RULE_LABEL } from './Card';

export function ColourClashHost({ view, offset }: HostGameProps<ColourClashHostView>) {
  const { phase } = view;
  useMusic('arcade', phase === 'results' ? 'reveal' : 'active', 'colour-clash');
  usePhaseSfx(view.round, phase, (p) => (p === 'playing' ? 'go' : p === 'results' ? 'timerEnd' : null));
  const count = Math.ceil(useRemaining(phase === 'ready' ? view.deadline : null, offset, 100) / 1000);
  const net = (l: { correct: number; wrong: number }) => l.correct * 20 - l.wrong * 15;
  const top = Math.max(1, ...view.live.map(net));
  return (
    <WithScoreboard show={phase === 'results'} entries={view.leaderboard} last={view.round === view.totalRounds}>
      <div className="mx-auto max-w-5xl">
        <div className="mb-6 flex items-center justify-between">
          <span className="chip bg-cyan/15 font-display text-lg text-cyan">Round {view.round} / {view.totalRounds}</span>
          <span className="chip bg-white/5 font-display text-lg">{view.rule === 'ink' ? 'Ink round' : 'Word round'}</span>
        </div>
        {phase === 'ready' && (
          <div className="py-10 text-center" data-testid="cc-ready">
            <Palette className="mx-auto size-14 text-cyan" />
            <h1 className="mt-4 text-5xl font-bold">{RULE_LABEL[view.rule]}</h1>
            <div className="mx-auto mt-8 inline-block rounded-3xl bg-white/5 px-12 py-6">
              <ClashWord card={view.sample} className="text-7xl" />
              <p className="mt-3 flex items-center justify-center gap-2 text-xl text-muted">
                Example: tap
                <span className="inline-block size-8 rounded-lg border-2 border-white/30" style={{ background: CLASH_COLOURS[view.rule === 'ink' ? view.sample.ink : view.sample.word].hex }} />
                <span className="font-bold text-ink">{view.rule === 'ink' ? 'the paint colour' : 'the colour the word names'}</span>
              </p>
              <p className="mt-2 text-lg text-muted">{view.rule === 'word' ? 'Phone buttons show colours only, no words. ' : ''}Buttons move after every tap.</p>
            </div>
            <motion.div key={count} initial={{ scale: 1.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="mt-8 font-display text-8xl font-bold text-yellow">{count > 0 ? count : 'GO!'}</motion.div>
          </div>
        )}
        {phase === 'playing' && (
          <div data-testid="cc-playing">
            <TimerBar deadline={view.deadline} total={view.roundTime} offset={offset} color="#22D3EE" ticks large />
            <h1 className="mt-6 text-center text-5xl font-bold text-cyan">{RULE_LABEL[view.rule]}</h1>
            <ul className="mt-8 space-y-2">
              {view.live.slice(0, 12).map((l) => (
                <li key={l.playerId} className="flex items-center gap-3">
                  <Avatar name={l.nickname} color={l.color} size={32} />
                  <span className="w-32 truncate font-semibold">{l.nickname}</span>
                  <div className="h-7 flex-1 overflow-hidden rounded-full bg-white/5">
                    <motion.div className="h-full rounded-full" style={{ background: l.color }} animate={{ width: `${Math.max(3, (Math.max(0, net(l)) / top) * 100)}%` }} transition={{ type: 'spring', stiffness: 200, damping: 25 }} />
                  </div>
                  <span className="w-24 text-right font-display text-xl font-bold tabular-nums"><span className="text-success">{l.correct}</span> / <span className="text-error">{l.wrong}</span></span>
                </li>
              ))}
            </ul>
          </div>
        )}
        {phase === 'results' && view.results && (
          <div data-testid="cc-results">
            <h1 className="mb-6 text-center text-4xl font-bold">Round results</h1>
            <ul className="mx-auto max-w-3xl space-y-2">
              {view.results.slice(0, 10).map((r, i) => (
                <motion.li key={r.playerId} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.06 }} className="card flex items-center gap-3 p-3">
                  <span className="w-8 text-center font-display text-2xl font-bold text-muted">{r.place === 1 ? <Trophy className="mx-auto size-6 text-yellow" /> : r.place}</span>
                  <Avatar name={r.nickname} color={r.color} size={32} />
                  <span className="flex-1 truncate font-semibold">{r.nickname}</span>
                  <span className="font-display text-xl"><span className="text-success">{r.correct} right</span> · <span className="text-error">{r.wrong} wrong</span></span>
                  <span className="w-20 text-right font-bold text-success">+{r.points}</span>
                </motion.li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </WithScoreboard>
  );
}
