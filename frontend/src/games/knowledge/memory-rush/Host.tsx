import { motion } from 'framer-motion';
import { Check, Eye } from 'lucide-react';
import { useEffect, useRef } from 'react';
import type { MemoryRushHostView } from '@dts/shared';
import type { HostGameProps } from '../../types';
import { TimerBar } from '../../../components/TimerBar';
import { useMusic } from '../../../audio/useAudio';
import { getAudio } from '../../../audio/AudioManager';
import { CHOICE_STYLES } from '../brain-battle/choices';
import { AnsweredChips, HostRoundLeaderboard, RevealScoreboard } from '../../common/RoundScreens';
import { MemoryItems } from './Items';

export const KIND_LABEL = { missing: 'Spot the missing one', count: 'Count them', order: 'Remember the order', color: 'Remember the colours' } as const;

export function MemoryRushHost({ view, room, offset }: HostGameProps<MemoryRushHostView>) {
  const { phase, reveal } = view;
  useMusic('knowledge', phase === 'memorise' || phase === 'question' ? 'active' : phase === 'reveal' ? 'reveal' : 'leaderboard', 'memory-rush');
  const last = useRef('');
  useEffect(() => {
    const key = `${view.round}-${phase}`;
    if (key === last.current) return;
    last.current = key;
    const audio = getAudio('host');
    if (phase === 'question') audio.sfx('timerEnd');
    if (phase === 'reveal') audio.sfx(reveal?.results.some((r) => r.correct) ? 'correct' : 'wrong');
    if (phase === 'leaderboard') audio.sfx('leaderboard');
  }, [phase, view.round, reveal]);

  if (phase === 'leaderboard') return <HostRoundLeaderboard entries={view.leaderboard} last={view.round === view.totalRounds} />;
  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="chip bg-purple/20 font-display text-lg text-violet">Round {view.round} / {view.totalRounds}</span>
          <span className="chip bg-white/5 text-muted">{KIND_LABEL[view.kind]}</span>
        </div>
        {phase === 'question' && <span className="font-display text-xl text-muted">{view.answeredIds.length} / {view.eligibleCount} answered</span>}
      </div>
      {phase === 'memorise' && view.items && (
        <div className="text-center" data-testid="mr-memorise">
          <h1 className="mb-8 flex items-center justify-center gap-3 text-4xl font-bold"><Eye className="size-10 text-cyan" /> Memorise!</h1>
          <MemoryItems items={view.items} kind={view.kind} large sequenceMs={900} />
          <div className="mx-auto mt-10 max-w-2xl">
            <TimerBar deadline={view.deadline} total={view.memoriseTime} offset={offset} color="#22D3EE" />
          </div>
        </div>
      )}
      {(phase === 'question' || phase === 'reveal') && view.question && view.choices && (
        <div>
          <h1 className="text-center text-4xl font-bold leading-tight sm:text-5xl" data-testid="mr-question">{view.question}</h1>
          {phase === 'question' && (
            <div className="mx-auto mt-8 max-w-3xl">
              <TimerBar deadline={view.deadline} total={view.answerTime} offset={offset} color="#8B5CF6" ticks large />
            </div>
          )}
          <div className={`${reveal ? 'mt-6' : 'mt-10'} grid gap-4 sm:grid-cols-2`}>
            {view.choices.map((c, i) => {
              const st = CHOICE_STYLES[i];
              const correct = reveal?.correctIndex === i;
              return (
                <div key={c} className={`flex items-center gap-4 rounded-3xl ${reveal ? 'p-4' : 'p-6'} ${st.bg} ${st.text} ${reveal && !correct ? 'opacity-30' : ''} ${correct ? 'ring-4 ring-white' : ''}`}>
                  <st.icon className="size-9 shrink-0 fill-current opacity-80" />
                  <span className="flex-1 font-display text-3xl font-semibold">{c}</span>
                  {reveal && <span className="font-display text-3xl font-bold">{reveal.distribution[i]}</span>}
                  {correct && <Check className="size-10" />}
                </div>
              );
            })}
          </div>
          {phase === 'question' && <div className="mt-8"><AnsweredChips players={room.players} doneIds={view.answeredIds} /></div>}
          {phase === 'reveal' && view.items && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-6 text-center">
              <div className="label mb-2">What you saw</div>
              <div className="flex flex-wrap justify-center gap-2 text-3xl">{view.items.map((it, i) => <span key={i}>{it.symbol}</span>)}</div>
            </motion.div>
          )}
          {phase === 'reveal' && <RevealScoreboard entries={view.leaderboard} last={view.round === view.totalRounds} className="mt-6" />}
        </div>
      )}
    </div>
  );
}
