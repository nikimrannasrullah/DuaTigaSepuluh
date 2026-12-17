import { AnimatePresence, motion } from 'framer-motion';
import { Brush, Check, MessageCircle, PartyPopper } from 'lucide-react';
import { useEffect, useRef } from 'react';
import type { DrawGuessHostView } from '@dts/shared';
import type { HostGameProps } from '../../types';
import { TimerBar } from '../../../components/TimerBar';
import { Leaderboard } from '../../../components/Leaderboard';
import { Avatar } from '../../../components/Avatar';
import { useMusic } from '../../../audio/useAudio';
import { getAudio } from '../../../audio/AudioManager';
import { useDrawingSync } from './useDrawingSync';
import { InkMeter, WordClue, WordHint } from './Hint';
import { RevealScoreboardColumn } from '../../common/RoundScreens';

export function DrawGuessHost({ view, offset, action, onEvent }: HostGameProps<DrawGuessHostView>) {
  const { phase } = view;
  useMusic('creative', phase === 'drawing' ? 'active' : phase === 'reveal' ? 'reveal' : phase === 'leaderboard' ? 'leaderboard' : 'lobby', 'draw-and-guess');
  const surface = useDrawingSync({ turn: view.turn, serverVersion: view.drawingVersion, onEvent, requestFull: () => void action('resync'), enabled: phase !== 'choosing' });
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => surface.attach(canvasRef.current), [surface, phase]);

  useEffect(
    () =>
      onEvent((msg) => {
        if (msg.type === 'draw:correct') getAudio('host').sfx('correct');
        if (msg.type === 'draw:guess') getAudio('host').sfx('guess');
      }),
    [onEvent],
  );
  const lastPhase = useRef('');
  useEffect(() => {
    const key = `${view.turn}-${phase}`;
    if (key === lastPhase.current) return;
    lastPhase.current = key;
    if (phase === 'reveal') getAudio('host').sfx(view.correct.length ? 'drawDone' : 'timerEnd');
    if (phase === 'leaderboard') getAudio('host').sfx('leaderboard');
  }, [phase, view.turn, view.correct.length]);

  if (phase === 'leaderboard') {
    return (
      <div className="mx-auto max-w-3xl">
        <h2 className="mb-6 text-center text-4xl font-bold">Leaderboard</h2>
        <Leaderboard entries={view.leaderboard} limit={10} />
        <p className="mt-6 text-center text-muted">{view.turn >= view.totalTurns ? 'Final results coming up…' : 'Next artist coming up…'}</p>
      </div>
    );
  }

  return (
    <div className="mx-auto grid max-w-7xl gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="flex flex-col items-center">
        <div className="mb-4 flex w-full items-center justify-between">
          <span className="chip bg-pink/20 font-display text-lg text-pink">Turn {view.turn} / {view.totalTurns}</span>
          <div className="flex items-center gap-2 text-lg">
            <Brush className="size-5 text-pink" />
            <Avatar name={view.drawerName} color={view.drawerColor} size={30} />
            <span className="font-display font-bold">{view.drawerName}</span>
            <span className="text-muted">is drawing</span>
          </div>
        </div>
        <div className="relative aspect-square w-full max-w-[min(68vh,100%)] overflow-hidden rounded-3xl border-4 border-white/10 shadow-[var(--shadow-glow-pink)]">
          <canvas ref={canvasRef} className="size-full" data-testid="host-canvas" />
          <AnimatePresence>
            {phase === 'choosing' && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 flex flex-col items-center justify-center bg-bg/85 text-center">
                <Brush className="size-16 animate-bounce text-pink" />
                <p className="mt-4 font-display text-3xl font-bold">{view.drawerName} is choosing a word…</p>
              </motion.div>
            )}
            {phase === 'reveal' && (
              <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-bg via-bg/90 to-transparent p-8 pt-24 text-center">
                <div className="label">The word was</div>
                <div className="mt-1 font-display text-6xl font-bold text-pink" data-testid="dg-word">{view.word}</div>
                {view.drawerPoints > 0 && <div className="mt-2 text-lg text-muted">{view.drawerName} earns <span className="font-bold text-success">+{view.drawerPoints}</span></div>}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {phase === 'reveal' ? (
        <aside>
          <RevealScoreboardColumn entries={view.leaderboard} last={view.turn >= view.totalTurns} />
        </aside>
      ) : (
      <aside className="space-y-5">
        <div className="card p-5">
          <div className="label mb-3 text-center">Guess the word</div>
          {phase === 'drawing' ? <WordHint hint={view.hint} large /> : <p className="text-center text-muted">{phase === 'choosing' ? 'Get ready…' : 'Round over'}</p>}
          {phase === 'drawing' && <div className="mt-4"><WordClue clue={view.clue} large /></div>}
          {phase === 'drawing' && view.inkLimit !== null && <div className="mt-4"><InkMeter limit={view.inkLimit} used={view.inkUsed} large /></div>}
          {phase === 'drawing' && (
            <div className="mt-5">
              <TimerBar deadline={view.deadline} total={view.drawTime} offset={offset} color="#F472B6" ticks />
            </div>
          )}
          {phase === 'choosing' && (
            <div className="mt-5">
              <TimerBar deadline={view.deadline} total={12} offset={offset} color="#FB923C" />
            </div>
          )}
        </div>
        <div className="card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center gap-2 font-display text-xl font-bold">
              <PartyPopper className="size-5 text-warning" /> Got it
            </h3>
            <span className="text-muted">
              {view.correct.length} / {view.guesserCount}
            </span>
          </div>
          {view.correct.length === 0 ? (
            <p className="text-muted">Nobody yet…</p>
          ) : (
            <ul className="space-y-2">
              <AnimatePresence>
                {view.correct.map((c, i) => (
                  <motion.li key={c.playerId} initial={{ x: 30, opacity: 0 }} animate={{ x: 0, opacity: 1 }} className="flex items-center gap-2.5 rounded-2xl bg-success/15 px-3 py-2">
                    <span className="w-5 font-display font-bold text-muted">{i + 1}</span>
                    <Avatar name={c.nickname} color={c.color} size={28} />
                    <span className="flex-1 truncate font-semibold">{c.nickname}</span>
                    <Check className="size-4 text-success" />
                    <span className="font-bold text-success">+{c.points}</span>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          )}
          <p className="mt-4 flex items-center gap-2 text-sm text-muted">
            <MessageCircle className="size-4" /> {view.guessCount} guess{view.guessCount === 1 ? '' : 'es'} so far (kept secret from the artist)
          </p>
        </div>
      </aside>
      )}
    </div>
  );
}
