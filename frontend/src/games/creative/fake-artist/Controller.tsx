import { motion } from 'framer-motion';
import { Brush, HelpCircle, Send, VenetianMask } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { DRAW_LIMITS, DRAW_SCALE, FAKE_ARTIST_BRUSH, FAKE_GUESS_SECONDS, type DrawOp, type FakeArtistPlayerView } from '@dts/shared';
import type { ControllerProps } from '../../types';
import { TimerBar } from '../../../components/TimerBar';
import { Button } from '../../../components/Button';
import { getAudio } from '../../../audio/AudioManager';
import { PhoneRankLine, PhoneWaiting } from '../../common/RoundScreens';
import { VotePlayers } from '../../common/VotePlayers';
import { useDrawingSync } from '../draw-and-guess/useDrawingSync';
import { Seats } from './Seats';

const FLUSH_MS = 50;

export function FakeArtistController({ view, send, sendFast, offset, room, me, onEvent }: ControllerProps<FakeArtistPlayerView>) {
  const turnTime = Number(room.selectedGame?.settings.turnTime ?? 20);
  const voteTime = Number(room.selectedGame?.settings.voteTime ?? 40);
  const audio = getAudio('controller');
  const surface = useDrawingSync({ turn: view.round, serverVersion: view.drawingVersion, onEvent, requestFull: () => void send('resync'), enabled: !view.myTurn });
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const showCanvas = view.phase === 'draw' || view.phase === 'vote';
  useEffect(() => surface.attach(canvasRef.current), [surface, showCanvas]);

  // One line per turn: drawn locally, streamed to the server, finished when the finger lifts.
  const [drew, setDrew] = useState(false);
  const queue = useRef<DrawOp[]>([]);
  const active = useRef<{ id: number; lastX: number; lastY: number; buf: number[] } | null>(null);
  const nextId = useRef(1);
  const turnKey = `${view.round}-${view.turnNumber}`;
  useEffect(() => setDrew(false), [turnKey]);
  useEffect(() => {
    if (view.myTurn) {
      audio.sfx('levelComplete');
      audio.vibrate([60, 40, 60]);
    }
  }, [view.myTurn, turnKey, audio]);
  const [guess, setGuess] = useState('');
  useEffect(() => setGuess(''), [view.round]);

  const flush = useCallback(() => {
    const a = active.current;
    if (a && a.buf.length) {
      queue.current.push({ op: 'points', id: a.id, pts: a.buf });
      a.buf = [];
    }
    while (queue.current.length) sendFast('draw', { ops: queue.current.splice(0, 20) });
  }, [sendFast]);
  useEffect(() => {
    const id = setInterval(flush, FLUSH_MS);
    return () => clearInterval(id);
  }, [flush]);

  const canDraw = view.phase === 'draw' && view.myTurn && !drew && !view.lineStarted;
  const toCanvas = (e: React.PointerEvent) => {
    const rect = canvasRef.current!.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * DRAW_SCALE);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * DRAW_SCALE);
    return [Math.min(DRAW_SCALE, Math.max(0, x)), Math.min(DRAW_SCALE, Math.max(0, y))] as const;
  };
  const onDown = (e: React.PointerEvent) => {
    if (!canDraw) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const [x, y] = toCanvas(e);
    const id = nextId.current++;
    const op: DrawOp = { op: 'begin', id, color: view.myColor, size: FAKE_ARTIST_BRUSH, erase: false, x, y };
    surface.apply([op]);
    queue.current.push(op);
    active.current = { id, lastX: x, lastY: y, buf: [] };
    setDrew(true);
  };
  const onMove = (e: React.PointerEvent) => {
    const a = active.current;
    if (!a) return;
    const [x, y] = toCanvas(e);
    if (Math.abs(x - a.lastX) + Math.abs(y - a.lastY) < 4) return;
    a.lastX = x;
    a.lastY = y;
    surface.apply([{ op: 'points', id: a.id, pts: [x, y] }]);
    a.buf.push(x, y);
    if (a.buf.length >= DRAW_LIMITS.maxPointsPerOp * 2 - 2) flush();
  };
  const onUp = () => {
    if (!active.current) return;
    flush();
    active.current = null;
    sendFast('end', {});
    audio.sfx('submit');
  };

  if (view.phase === 'reveal' && view.reveal) {
    const r = view.reveal;
    const wasFaker = r.fakerId === me.id;
    return (
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="flex flex-1 flex-col items-center justify-center px-6 text-center" data-testid="fa-result">
        <div className="label">The word was</div>
        <div className="font-display text-4xl font-bold text-pink">{r.word}</div>
        <p className="mt-3 text-lg">{wasFaker ? 'You were the fake artist.' : `The fake artist was ${r.fakerName}.`}</p>
        <p className="text-muted">{r.fakerLeft ? 'They left the room.' : !r.caught ? 'Not caught!' : r.guessedWord ? 'Caught, but they guessed the word!' : 'Caught!'}</p>
        <div className={`mt-3 font-display text-4xl font-bold ${view.myPoints ? 'text-success' : 'text-muted'}`}>+{view.myPoints}</div>
        <PhoneRankLine rank={view.rank} score={view.score} />
      </motion.div>
    );
  }

  if (view.phase === 'guess') {
    if (view.role !== 'faker') return <PhoneWaiting icon={<HelpCircle className="size-12 text-warning" />} title="Faker caught!" detail="They get one guess at the word…" />;
    if (view.myGuess) return <PhoneWaiting icon={<Send className="size-12 text-warning" />} title="Guess sent" detail={view.myGuess} />;
    return (
      <div className="flex flex-1 flex-col justify-center gap-4 p-5">
        <TimerBar deadline={view.deadline} total={FAKE_GUESS_SECONDS} offset={offset} color="#FB923C" />
        <h2 className="text-center text-3xl font-bold">You’ve been caught!</h2>
        <p className="text-center text-muted">Guess the secret word ({view.category}) to steal the round.</p>
        <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); if (guess.trim()) void send('guess', { round: view.round, text: guess.trim() }); }}>
          <input className="input text-center text-2xl" value={guess} onChange={(e) => setGuess(e.target.value)} placeholder="The word is…" maxLength={40} autoFocus autoComplete="off" data-testid="fa-guess" />
          <Button type="submit" size="lg" icon={<Send className="size-5" />} disabled={!guess.trim()} audioRole="controller">Guess</Button>
        </form>
      </div>
    );
  }

  const header =
    view.role === 'faker' ? (
      <div className="flex items-center gap-2 rounded-2xl bg-warning/15 p-3">
        <VenetianMask className="size-7 shrink-0 text-warning" />
        <div>
          <div className="font-display text-lg font-bold text-warning">You’re the fake artist!</div>
          <div className="text-sm">Category: <b>{view.category}</b>. Blend in.</div>
        </div>
      </div>
    ) : view.role === 'artist' ? (
      <div className="rounded-2xl bg-white/5 p-3 text-center">
        <div className="text-xs uppercase tracking-wider text-muted">{view.category}</div>
        <div className="font-display text-2xl font-bold text-pink" data-testid="fa-secret">{view.word}</div>
      </div>
    ) : (
      <p className="text-center text-muted">You’ll join in next round.</p>
    );

  return (
    <div className="flex flex-1 flex-col gap-3 p-3">
      {header}
      {view.phase === 'draw' && (
        <>
          <TimerBar deadline={view.deadline} total={turnTime} offset={offset} color="#F472B6" />
          <p className="flex items-center justify-center gap-2 text-center font-semibold">
            {view.myTurn ? (
              <><Brush className="size-5 text-pink" /> {drew || view.lineStarted ? 'Nice line!' : 'Your turn: draw ONE line'}</>
            ) : (
              `${view.turn?.nickname ?? 'Next artist'} is drawing…`
            )}
          </p>
        </>
      )}
      {view.phase === 'vote' && <TimerBar deadline={view.deadline} total={voteTime} offset={offset} color="#F472B6" />}
      <div className={`relative mx-auto aspect-square w-full overflow-hidden rounded-2xl border-2 ${canDraw ? 'border-pink' : 'border-white/10'} ${view.phase === 'vote' ? 'max-w-[min(100%,30vh)]' : 'max-w-[min(100%,56vh)]'}`}>
        <canvas ref={canvasRef} className="size-full touch-none" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} data-testid="fa-pad" />
      </div>
      {view.phase === 'draw' && <Seats seats={view.seats} turnId={view.turn?.playerId ?? null} />}
      {view.phase === 'vote' && view.role !== 'spectator' && (
        <>
          <h2 className="text-center text-xl font-bold">{view.myVote ? 'Vote locked in' : 'Who is the fake artist?'}</h2>
          <VotePlayers options={view.seats} myId={me.id} myVote={view.myVote} onVote={(id) => { audio.sfx('submit'); void send('vote', { round: view.round, playerId: id }); }} />
        </>
      )}
    </div>
  );
}
