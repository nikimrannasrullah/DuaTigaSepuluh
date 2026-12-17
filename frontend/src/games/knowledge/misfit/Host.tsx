import { motion } from 'framer-motion';
import { Check, Lightbulb } from 'lucide-react';
import type { MisfitHostView } from '@dts/shared';
import type { HostGameProps } from '../../types';
import { TimerBar } from '../../../components/TimerBar';
import { useMusic } from '../../../audio/useAudio';
import { CHOICE_STYLES } from '../brain-battle/choices';
import { AnsweredChips } from '../../common/RoundScreens';
import { WithScoreboard } from '../../common/RevealBoard';
import { usePhaseSfx } from '../../common/usePhaseSfx';

export function MisfitHost({ view, room, offset }: HostGameProps<MisfitHostView>) {
  const { phase, reveal } = view;
  useMusic('knowledge', phase === 'question' ? 'active' : 'reveal', 'misfit');
  usePhaseSfx(view.round, phase, (p) => (p === 'reveal' ? (reveal?.results.some((r) => r.correct) ? 'correct' : 'wrong') : null));
  return (
    <WithScoreboard show={phase === 'reveal'} entries={view.leaderboard} last={view.round === view.totalRounds}>
      <div className="mx-auto max-w-5xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <span className="chip bg-purple/20 font-display text-lg text-violet">Round {view.round} / {view.totalRounds}</span>
          {phase === 'question' && <span className="font-display text-xl text-muted">{view.answeredIds.length} / {view.eligibleCount} answered</span>}
        </div>
        <h1 className="text-center text-5xl font-bold" data-testid="mf-title">Which one is the misfit?</h1>
        {phase === 'question' && (
          <div className="mx-auto mt-8 max-w-3xl">
            <TimerBar deadline={view.deadline} total={view.questionTime} offset={offset} color="#8B5CF6" ticks large />
          </div>
        )}
        <div className="mt-10 grid gap-4 sm:grid-cols-2">
          {view.items.map((item, i) => {
            const st = CHOICE_STYLES[i];
            const correct = reveal?.correctIndex === i;
            return (
              <motion.div key={`${view.round}-${item}`} initial={{ opacity: 0, y: 12 }} animate={{ opacity: reveal && !correct ? 0.3 : 1, y: 0 }} transition={{ delay: phase === 'question' ? i * 0.08 : 0 }} className={`flex items-center gap-4 rounded-3xl p-7 ${st.bg} ${st.text} ${correct ? 'ring-4 ring-white' : ''}`}>
                <st.icon className="size-9 shrink-0 fill-current opacity-80" />
                <span className="flex-1 font-display text-4xl font-semibold">{item}</span>
                {reveal && <span className="font-display text-3xl font-bold">{reveal.distribution[i]}</span>}
                {correct && <Check className="size-10" />}
              </motion.div>
            );
          })}
        </div>
        {phase === 'question' && <div className="mt-8"><AnsweredChips players={room.players} doneIds={view.answeredIds} /></div>}
        {reveal && (
          <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mx-auto mt-8 flex max-w-3xl items-center justify-center gap-3 text-center text-2xl" data-testid="mf-reason">
            <Lightbulb className="size-8 shrink-0 text-yellow" /> {reveal.reason}
          </motion.p>
        )}
      </div>
    </WithScoreboard>
  );
}
