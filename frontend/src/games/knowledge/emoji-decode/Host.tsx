import { motion } from 'framer-motion';
import { useEffect, useRef } from 'react';
import type { EmojiDecodeHostView } from '@dts/shared';
import type { HostGameProps } from '../../types';
import { TimerBar } from '../../../components/TimerBar';
import { Avatar } from '../../../components/Avatar';
import { useMusic } from '../../../audio/useAudio';
import { getAudio } from '../../../audio/AudioManager';
import { AnsweredChips, RevealScoreboard } from '../../common/RoundScreens';
import { AnswerBlanks, CategoryBanner } from './Hint';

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
  const lastLetters = useRef(0);
  useEffect(() => {
    if (phase === 'question' && puzzle.revealedLetters > lastLetters.current) getAudio('host').sfx('tick');
    lastLetters.current = puzzle.revealedLetters;
  }, [phase, puzzle.revealedLetters]);

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <span className="chip bg-purple/20 font-display text-lg text-violet">Puzzle {view.round} / {view.totalRounds}</span>
        {phase === 'question' && <span className="font-display text-xl text-muted">{view.solvedIds.length} / {view.eligibleCount} cracked it</span>}
      </div>
      <CategoryBanner puzzle={puzzle} large />
      <motion.div key={puzzle.id} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="mt-4 text-center text-[min(8rem,12vw)] leading-tight tracking-widest" data-testid="ed-emojis">
        {puzzle.emojis}
      </motion.div>
      <div className="mx-auto mt-6 max-w-5xl">
        {reveal ? (
          <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-center font-display text-5xl font-bold text-success" data-testid="ed-correct">
            {reveal.answer}
          </motion.div>
        ) : (
          <AnswerBlanks hint={puzzle.hint} large />
        )}
      </div>
      {phase === 'question' && (
        <div className="mx-auto mt-8 max-w-3xl">
          <TimerBar deadline={view.deadline} total={view.questionTime} offset={offset} color="#8B5CF6" ticks large />
          <p className="mt-2 text-center text-muted">
            {puzzle.revealedLetters > 0 ? `${puzzle.revealedLetters} letter${puzzle.revealedLetters === 1 ? '' : 's'} revealed. Type your answer on your phone.` : 'Type your answer on your phone. Letters drop in as time runs out.'}
          </p>
        </div>
      )}
      {phase === 'question' ? (
        <div className="mt-8">
          <AnsweredChips players={room.players} doneIds={view.solvedIds} />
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
