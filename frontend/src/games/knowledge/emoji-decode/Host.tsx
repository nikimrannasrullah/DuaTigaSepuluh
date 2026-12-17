import { motion } from 'framer-motion';
import { Check } from 'lucide-react';
import { useEffect, useRef } from 'react';
import type { EmojiDecodeHostView } from '@dts/shared';
import type { HostGameProps } from '../../types';
import { TimerBar } from '../../../components/TimerBar';
import { Avatar } from '../../../components/Avatar';
import { useMusic } from '../../../audio/useAudio';
import { getAudio } from '../../../audio/AudioManager';
import { AnsweredChips, RevealScoreboard } from '../../common/RoundScreens';
import { CHOICE_STYLES } from '../brain-battle/choices';

export function EmojiDecodeHost({ view, room, offset }: HostGameProps<EmojiDecodeHostView>) {
  const { phase, puzzle, reveal } = view;
  useMusic('knowledge', phase === 'question' ? 'active' : 'reveal', 'emoji-decode');
  const last = useRef('');
  useEffect(() => {
    const key = `${view.round}-${phase}`;
    if (key === last.current) return;
    last.current = key;
    if (phase === 'reveal') getAudio('host').sfx('correct');
  }, [phase, view.round]);

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="chip bg-purple/20 font-display text-lg text-violet">Puzzle {view.round} / {view.totalRounds}</span>
          <span className="chip bg-white/5 text-muted">{puzzle.category}</span>
        </div>
        {phase === 'question' && <span className="font-display text-xl text-muted">{view.answeredIds.length} / {view.eligibleCount} answered</span>}
      </div>
      <motion.div key={puzzle.id} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-center text-[min(9rem,14vw)] leading-tight tracking-widest" data-testid="ed-emojis">
        {puzzle.emojis}
      </motion.div>
      {phase === 'question' && (
        <div className="mx-auto mt-6 max-w-3xl">
          <TimerBar deadline={view.deadline} total={view.questionTime} offset={offset} color="#8B5CF6" ticks large />
        </div>
      )}
      <div className="mx-auto mt-6 grid max-w-5xl gap-3 sm:grid-cols-2">
        {puzzle.choices.map((c, i) => {
          const st = CHOICE_STYLES[i];
          const right = reveal?.correctIndex === i;
          const dim = reveal && !right;
          return (
            <div key={c} className={`flex items-center gap-3 rounded-3xl p-4 ${st.bg} ${st.text} font-display text-2xl font-semibold shadow-lg transition ${dim ? 'opacity-30' : ''} ${right ? 'ring-4 ring-white' : ''}`} data-testid={right ? 'ed-correct' : undefined}>
              <st.icon className="size-7 shrink-0 fill-current opacity-80" />
              <span className="flex-1 leading-tight">{c}</span>
              {reveal && <span className="rounded-full bg-black/25 px-3 py-0.5 text-lg">{reveal.distribution[i]}</span>}
              {right && <Check className="size-8" />}
            </div>
          );
        })}
      </div>
      {phase === 'question' ? (
        <div className="mt-8">
          <AnsweredChips players={room.players} doneIds={view.answeredIds} />
        </div>
      ) : (
        reveal && (
          <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
            <div className="card p-4">
              <h3 className="mb-3 font-display text-xl font-bold">Who cracked it</h3>
              <ul className="flex flex-wrap gap-2">
                {reveal.results.filter((r) => r.correct).map((r) => (
                  <li key={r.playerId} className="flex items-center gap-2 rounded-full bg-success/15 py-1 pl-1 pr-3">
                    <Avatar name={r.nickname} color={r.color} size={26} />
                    <span className="font-semibold">{r.nickname}</span>
                    <span className="font-bold text-success">+{r.points}</span>
                  </li>
                ))}
                {!reveal.results.some((r) => r.correct) && <p className="text-muted">Nobody this time!</p>}
              </ul>
            </div>
            <RevealScoreboard entries={view.leaderboard} last={view.round === view.totalRounds} />
          </div>
        )
      )}
    </div>
  );
}
