import { motion } from 'framer-motion';
import { Check, Send, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { EmojiDecodePlayerView } from '@dts/shared';
import type { ControllerProps } from '../../types';
import { TimerBar } from '../../../components/TimerBar';
import { Button } from '../../../components/Button';
import { getAudio } from '../../../audio/AudioManager';
import { PhoneRankLine } from '../../common/RoundScreens';
import { AnswerBlanks, CategoryBanner } from './Hint';

export function EmojiDecodeController({ view, send, offset, room }: ControllerProps<EmojiDecodePlayerView>) {
  const total = Number(room.selectedGame?.settings.questionTime ?? 35);
  const [text, setText] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const audio = getAudio('controller');

  // A fresh puzzle starts with an empty box.
  useEffect(() => setText(''), [view.round]);
  const solvedBefore = useRef(false);
  useEffect(() => {
    if (view.solved && !solvedBefore.current) {
      audio.sfx('correct');
      audio.vibrate(80);
    }
    solvedBefore.current = view.solved;
  }, [view.solved, audio]);
  const guessCount = useRef(0);
  useEffect(() => {
    const g = view.myGuesses;
    if (g.length > guessCount.current) {
      audio.sfx('wrong');
      audio.vibrate(g[g.length - 1]?.close ? [30, 30, 30] : [40, 40, 40]);
    }
    guessCount.current = g.length;
  }, [view.myGuesses, audio]);

  if (view.phase === 'reveal') {
    const r = view.result;
    return (
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="flex flex-1 flex-col items-center justify-center px-6 text-center" data-testid="ed-result">
        {r?.correct ? <Check className="size-16 text-success" /> : <X className="size-16 text-error" />}
        <div className="mt-2 text-3xl font-bold">{r?.correct ? 'Cracked it!' : view.myGuesses.length ? 'Not this time' : 'Too slow!'}</div>
        <div className="mt-3 text-sm text-muted">The answer was</div>
        <div className="font-display text-2xl font-bold text-success">{view.answer}</div>
        {r?.correct && <div className="mt-3 font-display text-3xl font-bold text-success">+{r.points}</div>}
        <PhoneRankLine rank={view.rank} score={view.score} />
      </motion.div>
    );
  }

  return (
    <div className="flex flex-1 flex-col gap-3 p-4">
      <div>
        <div className="mb-1 text-xs text-muted">Puzzle {view.round}/{view.totalRounds}</div>
        <TimerBar deadline={view.deadline} total={total} offset={offset} color="#8B5CF6" />
      </div>
      <CategoryBanner puzzle={view.puzzle} />
      <div className="text-center text-5xl leading-tight tracking-widest">{view.puzzle.emojis}</div>
      {view.solved ? (
        <motion.div initial={{ scale: 0.8 }} animate={{ scale: 1 }} className="flex flex-1 flex-col items-center justify-center rounded-3xl bg-success/15 p-4 text-center" data-testid="ed-solved">
          <Check className="size-12 text-success" />
          <p className="mt-2 text-2xl font-bold">You got it!</p>
          <p className="font-display text-xl font-bold">{view.answer}</p>
          <p className="font-display text-2xl font-bold text-success">+{view.myPoints}</p>
        </motion.div>
      ) : (
        <>
          <AnswerBlanks hint={view.puzzle.hint} />
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              const t = text.trim();
              if (!t) return;
              void send('guess', { round: view.round, text: t });
              audio.sfx('submit');
              setText('');
              input.current?.focus();
            }}
          >
            <input
              ref={input}
              className="input flex-1 text-lg"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Type your answer…"
              maxLength={80}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              enterKeyHint="send"
              data-testid="ed-input"
            />
            <Button type="submit" size="md" icon={<Send className="size-5" />} audioRole="controller" silent aria-label="Send answer" data-testid="ed-submit" />
          </form>
          <ul className="flex flex-wrap gap-1.5">
            {view.myGuesses.slice().reverse().map((g, i) => (
              <li key={`${g.text}-${i}`} className={`chip text-sm ${g.close ? 'bg-warning/20 text-warning' : 'bg-white/5 text-muted line-through'}`}>
                {g.text}
                {g.close && ' — so close!'}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
