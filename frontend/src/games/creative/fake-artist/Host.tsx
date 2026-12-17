import { AnimatePresence, motion } from 'framer-motion';
import { HelpCircle, Search, Vote } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { FAKE_GUESS_SECONDS, type FakeArtistHostView } from '@dts/shared';
import type { HostGameProps } from '../../types';
import { TimerBar } from '../../../components/TimerBar';
import { Avatar } from '../../../components/Avatar';
import { useMusic } from '../../../audio/useAudio';
import { getAudio } from '../../../audio/AudioManager';
import { RevealScoreboardColumn } from '../../common/RoundScreens';
import { useDrawingSync } from '../draw-and-guess/useDrawingSync';
import { Seats } from './Seats';

export function FakeArtistHost({ view, offset, action, onEvent }: HostGameProps<FakeArtistHostView>) {
  const { phase, reveal } = view;
  useMusic('creative', phase === 'reveal' ? 'reveal' : 'active', 'fake-artist');
  const surface = useDrawingSync({ turn: view.round, serverVersion: view.drawingVersion, onEvent, requestFull: () => void action('resync'), enabled: true });
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => surface.attach(canvasRef.current), [surface]);
  const last = useRef('');
  useEffect(() => {
    const key = `${view.round}-${phase}-${view.turnNumber}`;
    if (key === last.current) return;
    last.current = key;
    if (phase === 'draw') getAudio('host').sfx('click');
    if (phase === 'vote' || phase === 'guess') getAudio('host').sfx('timerEnd');
    if (phase === 'reveal') getAudio('host').sfx(reveal?.caught && !reveal.guessedWord ? 'correct' : 'eliminated');
  }, [phase, view.round, view.turnNumber, reveal?.caught, reveal?.guessedWord]);

  const votesFor = (id: string) => reveal?.votes.find((v) => v.playerId === id)?.votes ?? 0;

  return (
    <div className="mx-auto grid max-w-7xl gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="flex flex-col items-center">
        <div className="mb-3 flex w-full flex-wrap items-center justify-between gap-2">
          <span className="chip bg-pink/20 font-display text-lg text-pink">Round {view.round} / {view.totalRounds}</span>
          <span className="font-display text-2xl">Category: <b className="text-warning">{view.category}</b></span>
        </div>
        <div className="relative aspect-square w-full max-w-[min(66vh,100%)] overflow-hidden rounded-3xl border-4 border-white/10 shadow-[var(--shadow-glow-pink)]">
          <canvas ref={canvasRef} className="size-full" data-testid="fa-canvas" />
          <AnimatePresence>
            {phase === 'reveal' && reveal && (
              <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-bg via-bg/90 to-transparent p-6 pt-20 text-center">
                <div className="label">The word was</div>
                <div className="font-display text-5xl font-bold text-pink" data-testid="fa-word">{reveal.word}</div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
      <aside className="space-y-4">
        {phase === 'draw' && (
          <div className="card p-5">
            {view.turn ? (
              <div className="flex items-center gap-3">
                <Avatar name={view.turn.nickname} color={view.turn.color} size={44} />
                <div>
                  <div className="font-display text-2xl font-bold">{view.turn.nickname}</div>
                  <div className="text-muted">draws one line · {view.turnNumber} / {view.totalTurns}</div>
                </div>
              </div>
            ) : (
              <p className="text-muted">Next artist…</p>
            )}
            <div className="mt-4">
              <TimerBar deadline={view.deadline} total={view.turnTime} offset={offset} color="#F472B6" />
            </div>
            <p className="mt-4 text-sm text-muted">Everyone knows the word except one fake artist. One line each, then vote!</p>
          </div>
        )}
        {phase === 'vote' && (
          <div className="card p-5">
            <h3 className="flex items-center gap-2 font-display text-2xl font-bold"><Search className="size-6 text-pink" /> Who’s the faker?</h3>
            <div className="mt-3">
              <TimerBar deadline={view.deadline} total={view.voteTime} offset={offset} color="#F472B6" ticks />
            </div>
            <p className="mt-3 text-muted"><Vote className="mr-1 inline size-4" />{view.votedIds.length} / {view.seats.length} voted</p>
          </div>
        )}
        {phase === 'guess' && (
          <div className="card p-5 text-center">
            <HelpCircle className="mx-auto size-12 text-warning" />
            <p className="mt-2 font-display text-2xl font-bold">Faker caught!</p>
            <p className="text-muted">One chance to guess the word and steal the round…</p>
            <div className="mt-3">
              <TimerBar deadline={view.deadline} total={FAKE_GUESS_SECONDS} offset={offset} color="#FB923C" ticks />
            </div>
          </div>
        )}
        {phase === 'reveal' && reveal && (
          <div className="card p-5">
            <div className="flex items-center gap-3">
              <Avatar name={reveal.fakerName} color={reveal.fakerColor} size={44} />
              <div>
                <div className="text-sm text-muted">The fake artist</div>
                <div className="font-display text-2xl font-bold" data-testid="fa-faker">{reveal.fakerName}</div>
              </div>
            </div>
            <p className="mt-3 text-lg">
              {reveal.fakerLeft
                ? 'The faker left the room.'
                : !reveal.caught
                  ? 'Got away with it!'
                  : reveal.guessedWord
                    ? `Caught, but guessed “${reveal.fakerGuess}” and stole the round!`
                    : `Caught!${reveal.fakerGuess ? ` Guessed “${reveal.fakerGuess}”. Wrong!` : ''}`}
            </p>
            <ul className="mt-3 space-y-1 text-sm">
              {view.seats.filter((s) => votesFor(s.playerId) > 0).map((s) => (
                <li key={s.playerId} className="flex justify-between"><span>{s.nickname}</span><span className="text-muted">{votesFor(s.playerId)} vote{votesFor(s.playerId) === 1 ? '' : 's'}</span></li>
              ))}
            </ul>
          </div>
        )}
        {phase === 'reveal' ? <RevealScoreboardColumn entries={view.leaderboard} last={view.round === view.totalRounds} limit={8} /> : (
          <div className="card p-4">
            <div className="label mb-2">Drawing order</div>
            <Seats seats={view.seats} turnId={view.turn?.playerId ?? null} large />
          </div>
        )}
      </aside>
    </div>
  );
}
