import { motion } from 'framer-motion';
import { Brush, Check, Eraser, Send, Trash2, Undo2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BRUSH_SIZES, DRAW_COLORS, DRAW_LIMITS, DRAW_SCALE, type DrawGuessPlayerView, type DrawOp } from '@dts/shared';
import type { ControllerProps } from '../../types';
import { TimerBar } from '../../../components/TimerBar';
import { Button } from '../../../components/Button';
import { getAudio } from '../../../audio/AudioManager';
import { DrawingSurface } from './surface';
import { useDrawingSync } from './useDrawingSync';
import { InkMeter, WordClue, WordHint } from './Hint';
import { PhoneRankLine } from '../../common/RoundScreens';

const FLUSH_MS = 50;

export function DrawGuessController(props: ControllerProps<DrawGuessPlayerView>) {
  const { view } = props;
  const audio = getAudio('controller');
  const lastKey = useRef('');
  useEffect(() => {
    const key = `${view.turn}-${view.phase}`;
    if (key === lastKey.current) return;
    lastKey.current = key;
    if (view.phase === 'choosing' && view.role === 'drawer') {
      audio.sfx('levelComplete');
      audio.vibrate([60, 40, 60]);
    }
  }, [view.turn, view.phase, view.role, audio]);

  if (view.phase === 'leaderboard') {
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
        <div className="label">Your score</div>
        <div className="font-display text-7xl font-bold text-pink">{view.score.toLocaleString()}</div>
        <p className="mt-6 text-muted">Check the leaderboard on the big screen!</p>
      </div>
    );
  }
  if (view.phase === 'reveal') {
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
        <div className="label">The word was</div>
        <div className="mt-1 font-display text-5xl font-bold text-pink">{view.word}</div>
        {view.myPoints > 0 ? (
          <div className="mt-6 font-display text-3xl font-bold text-success">+{view.myPoints}</div>
        ) : (
          <p className="mt-6 text-muted">{view.role === 'drawer' ? 'Nobody guessed it this time.' : 'Better luck next round!'}</p>
        )}
        <PhoneRankLine rank={view.rank} score={view.score} />
      </div>
    );
  }
  return view.role === 'drawer' ? <DrawerPad {...props} /> : <GuesserPad {...props} />;
}

// ------------------------------------------------------------------ drawer

function DrawerPad({ view, send, sendFast, offset, room }: ControllerProps<DrawGuessPlayerView>) {
  const drawTime = Number(room.selectedGame?.settings.drawTime ?? 80);
  const surface = useRef(new DrawingSurface()).current;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [color, setColor] = useState(DRAW_COLORS[0]);
  const [size, setSize] = useState(BRUSH_SIZES[1]);
  const [erase, setErase] = useState(false);
  const queue = useRef<DrawOp[]>([]);
  const nextId = useRef(1);
  const active = useRef<{ id: number; lastX: number; lastY: number; buf: number[] } | null>(null);
  const turnRef = useRef(view.turn);
  const audio = getAudio('controller');
  // Lines started locally this turn; the server's count wins if it is higher.
  const [started, setStarted] = useState(0);
  const inkUsed = Math.max(started, view.inkUsed);
  const outOfInk = view.inkLimit !== null && inkUsed >= view.inkLimit;

  useEffect(() => {
    if (turnRef.current !== view.turn) {
      turnRef.current = view.turn;
      nextId.current = 1;
      surface.reset();
      setStarted(0);
    }
  }, [view.turn, surface]);

  useEffect(() => {
    surface.attach(canvasRef.current);
    const onResize = () => surface.resize();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [surface, view.phase]);

  const flush = useCallback(() => {
    const a = active.current;
    if (a && a.buf.length) {
      queue.current.push({ op: 'points', id: a.id, pts: a.buf });
      a.buf = [];
    }
    if (queue.current.length === 0) return;
    // Split into protocol-sized batches.
    while (queue.current.length) sendFast('draw', { ops: queue.current.splice(0, 20) });
  }, [sendFast]);

  useEffect(() => {
    const id = setInterval(flush, FLUSH_MS);
    return () => clearInterval(id);
  }, [flush]);

  const toCanvas = (e: React.PointerEvent) => {
    const rect = canvasRef.current!.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * DRAW_SCALE);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * DRAW_SCALE);
    return [Math.min(DRAW_SCALE, Math.max(0, x)), Math.min(DRAW_SCALE, Math.max(0, y))] as const;
  };

  const local = (op: DrawOp) => surface.apply([op]);

  const onDown = (e: React.PointerEvent) => {
    if (view.phase !== 'drawing' || surface.strokes.length >= DRAW_LIMITS.maxStrokes) return;
    if (outOfInk) {
      audio.sfx('wrong');
      audio.vibrate([30, 40, 30]);
      return;
    }
    setStarted((n) => n + 1);
    e.currentTarget.setPointerCapture(e.pointerId);
    const [x, y] = toCanvas(e);
    const id = nextId.current++;
    const op: DrawOp = { op: 'begin', id, color, size, erase, x, y };
    local(op);
    queue.current.push(op);
    active.current = { id, lastX: x, lastY: y, buf: [] };
  };
  const onMove = (e: React.PointerEvent) => {
    const a = active.current;
    if (!a) return;
    const [x, y] = toCanvas(e);
    if (Math.abs(x - a.lastX) + Math.abs(y - a.lastY) < 4) return;
    a.lastX = x;
    a.lastY = y;
    local({ op: 'points', id: a.id, pts: [x, y] });
    a.buf.push(x, y);
    if (a.buf.length >= DRAW_LIMITS.maxPointsPerOp * 2 - 2) flush();
  };
  const onUp = () => {
    flush();
    active.current = null;
  };

  const command = (op: DrawOp) => {
    flush();
    local(op);
    sendFast('draw', { ops: [op] });
    audio.sfx('click');
  };

  if (view.phase === 'choosing') {
    return (
      <div className="flex flex-1 flex-col justify-center gap-4 p-5">
        <div className="text-center">
          <Brush className="mx-auto size-10 text-pink" />
          <h2 className="mt-2 text-3xl font-bold">You're the artist!</h2>
          <p className="text-muted">Pick a word to draw. Keep it secret!</p>
        </div>
        <TimerBar deadline={view.deadline} total={12} offset={offset} color="#FB923C" />
        {view.choices?.map((w, i) => (
          <Button key={w} size="lg" variant={i === 0 ? 'primary' : 'secondary'} className="w-full !text-2xl" audioRole="controller" onClick={() => send('choose', { index: i })} data-testid={`word-${i}`}>
            {w}
          </Button>
        ))}
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col gap-3 p-3">
      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="text-xs uppercase tracking-wider text-muted">Draw</div>
          <div className="font-display text-2xl font-bold text-pink" data-testid="secret-word">{view.word}</div>
        </div>
        <div className="w-36">
          <TimerBar deadline={view.deadline} total={drawTime} offset={offset} color="#F472B6" />
        </div>
      </div>
      {view.inkLimit !== null && <InkMeter limit={view.inkLimit} used={inkUsed} />}
      <div className="relative mx-auto aspect-square w-full max-w-[min(100%,62vh)] overflow-hidden rounded-2xl border-2 border-white/10">
        <canvas
          ref={canvasRef}
          className="size-full touch-none"
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          onPointerLeave={onUp}
          data-testid="draw-canvas"
        />
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        {DRAW_COLORS.map((c) => (
          <button
            key={c}
            onClick={() => {
              setColor(c);
              setErase(false);
            }}
            className={`size-9 rounded-full border-2 transition ${!erase && color === c ? 'scale-110 border-white ring-2 ring-pink' : 'border-white/20'}`}
            style={{ background: c }}
            aria-label={`Colour ${c}`}
          />
        ))}
      </div>
      <div className="flex items-center justify-between gap-2">
        <div className="flex gap-1.5">
          {BRUSH_SIZES.map((s) => (
            <button key={s} onClick={() => setSize(s)} className={`flex size-11 items-center justify-center rounded-xl ${size === s ? 'bg-pink/25 ring-2 ring-pink' : 'bg-white/5'}`} aria-label={`Brush size ${s}`}>
              <span className="rounded-full bg-ink" style={{ width: Math.max(4, s / 2), height: Math.max(4, s / 2) }} />
            </button>
          ))}
        </div>
        <div className="flex gap-1.5">
          <button onClick={() => setErase((v) => !v)} className={`flex size-11 items-center justify-center rounded-xl ${erase ? 'bg-pink/25 ring-2 ring-pink' : 'bg-white/5'}`} aria-label="Eraser">
            <Eraser className="size-5" />
          </button>
          <button onClick={() => command({ op: 'undo' })} className="flex size-11 items-center justify-center rounded-xl bg-white/5" aria-label="Undo">
            <Undo2 className="size-5" />
          </button>
          <button onClick={() => command({ op: 'clear' })} className="flex size-11 items-center justify-center rounded-xl bg-white/5 text-error" aria-label="Clear canvas">
            <Trash2 className="size-5" />
          </button>
        </div>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ guesser

function GuesserPad({ view, send, offset, onEvent, room }: ControllerProps<DrawGuessPlayerView>) {
  const drawTime = Number(room.selectedGame?.settings.drawTime ?? 80);
  const [text, setText] = useState('');
  const audio = getAudio('controller');
  const surface = useDrawingSync({ turn: view.turn, serverVersion: view.drawingVersion, onEvent, requestFull: () => void send('resync'), enabled: view.phase === 'drawing' });
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => surface.attach(canvasRef.current), [surface, view.phase]);
  const guessedBefore = useRef(false);
  useEffect(() => {
    if (view.guessed && !guessedBefore.current) {
      audio.sfx('correct');
      audio.vibrate(80);
    }
    guessedBefore.current = view.guessed;
  }, [view.guessed, audio]);
  const lastGuessCount = useRef(0);
  useEffect(() => {
    const g = view.myGuesses;
    if (g.length > lastGuessCount.current && g[g.length - 1]?.close) audio.vibrate([30, 30, 30]);
    lastGuessCount.current = g.length;
  }, [view.myGuesses, audio]);

  if (view.phase === 'choosing') {
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
        <Brush className="size-12 animate-bounce text-pink" />
        <p className="mt-4 text-2xl font-bold">{view.drawerName} is picking a word…</p>
        <p className="mt-2 text-muted">Get ready to guess!</p>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col gap-3 p-3">
      <TimerBar deadline={view.deadline} total={drawTime} offset={offset} color="#F472B6" />
      <WordHint hint={view.hint} />
      <WordClue clue={view.clue} />
      <InkMeter limit={view.inkLimit} used={view.inkUsed} />
      <div className="mx-auto aspect-square w-full max-w-[min(100%,34vh)] overflow-hidden rounded-2xl border-2 border-white/10">
        <canvas ref={canvasRef} className="size-full" />
      </div>
      {view.guessed ? (
        <motion.div initial={{ scale: 0.8 }} animate={{ scale: 1 }} className="flex flex-1 flex-col items-center justify-center rounded-3xl bg-success/15 p-4 text-center" data-testid="dg-guessed">
          <Check className="size-12 text-success" />
          <p className="mt-2 text-2xl font-bold">You got it!</p>
          <p className="font-display text-2xl font-bold text-success">+{view.myPoints}</p>
        </motion.div>
      ) : (
        <>
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              const t = text.trim();
              if (!t) return;
              void send('guess', { text: t });
              audio.sfx('submit');
              setText('');
            }}
          >
            <input className="input flex-1 text-lg" value={text} onChange={(e) => setText(e.target.value)} placeholder="Type a guess…" maxLength={40} autoComplete="off" autoCorrect="off" data-testid="guess-input" />
            <Button type="submit" size="md" icon={<Send className="size-5" />} audioRole="controller" silent aria-label="Send guess" data-testid="guess-submit" />
          </form>
          <ul className="flex flex-wrap gap-1.5">
            {view.myGuesses.slice(-8).reverse().map((g, i) => (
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
