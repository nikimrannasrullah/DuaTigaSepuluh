import { AnimatePresence, motion } from 'framer-motion';
import { Palette } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { CLASH_COLOURS, type ColourClashPlayerView } from '@dts/shared';
import { PhoneRankLine } from '../../common/RoundScreens';
import type { ControllerProps } from '../../types';
import { getAudio } from '../../../audio/AudioManager';
import { useRemaining } from '../../../hooks/useServerClock';
import { TimerBar } from '../../../components/TimerBar';
import { ClashWord, RULE_LABEL } from './Card';

export function ColourClashController({ view, sendFast, offset, room }: ControllerProps<ColourClashPlayerView>) {
  const total = Number(room.selectedGame?.settings.roundTime ?? 20);
  const audio = getAudio('controller');
  const [local, setLocal] = useState({ round: 0, index: 0, correct: 0, wrong: 0 });
  const [flash, setFlash] = useState<{ ok: boolean; key: number } | null>(null);
  const lastTap = useRef(0);
  const count = Math.ceil(useRemaining(view.phase === 'ready' ? view.deadline : null, offset, 100) / 1000);

  useEffect(() => {
    if (view.phase === 'playing') audio.vibrate(60);
  }, [view.phase, audio]);

  if (view.phase === 'results') {
    const r = view.result;
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-6 text-center" data-testid="cc-result">
        <div className="label">This round</div>
        <div className="font-display text-6xl font-bold"><span className="text-success">{r?.correct ?? 0}</span> <span className="text-3xl text-muted">right</span></div>
        <div className="mt-1 text-xl text-error">{r?.wrong ?? 0} wrong</div>
        <div className="mt-3 text-xl">Place <span className="font-bold">#{r?.place ?? '–'}</span> · <span className="font-bold text-success">+{r?.points ?? 0}</span></div>
        <PhoneRankLine rank={view.rank} score={view.score} />
      </div>
    );
  }
  if (view.phase === 'ready' || !view.cards) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
        <Palette className="size-14 text-cyan" />
        <h2 className="mt-3 text-3xl font-bold">{RULE_LABEL[view.rule]}</h2>
        <p className="mt-2 text-muted">{view.rule === 'ink' ? 'Ignore what the word says.' : 'Ignore the paint. The buttons are colours only, no words.'}</p>
        <p className="mt-1 text-sm text-muted">The buttons move around after every tap.</p>
        <div className="mt-6 font-display text-8xl font-bold text-yellow">{count > 0 ? count : 'GO!'}</div>
      </div>
    );
  }

  const mine = local.round === view.round ? local : { round: view.round, index: 0, correct: 0, wrong: 0 };
  const index = Math.max(mine.index, view.progress);
  const card = view.cards[index];
  const answer = (choice: number) => (e: React.PointerEvent) => {
    e.preventDefault();
    if (!card) return;
    // Never faster than the server accepts.
    const now = performance.now();
    if (now - lastTap.current < 1000 / 6) return;
    lastTap.current = now;
    const ok = choice === (view.rule === 'ink' ? card.ink : card.word);
    sendFast('answer', { round: view.round, index, choice });
    setLocal({ round: view.round, index: index + 1, correct: Math.max(mine.correct, view.correct) + (ok ? 1 : 0), wrong: Math.max(mine.wrong, view.wrong) + (ok ? 0 : 1) });
    setFlash({ ok, key: index });
    audio.vibrate(ok ? 8 : [40, 30, 40]);
    if (!ok) audio.sfx('wrong');
  };
  return (
    <div className="flex flex-1 flex-col gap-3 p-3 touch-none select-none">
      <TimerBar deadline={view.deadline} total={total} offset={offset} color="#22D3EE" />
      <div className="flex justify-between px-1 text-lg font-semibold">
        <span className="text-success">✓ {Math.max(mine.correct, view.correct)}</span>
        <span className="text-sm text-muted">{RULE_LABEL[view.rule]}</span>
        <span className="text-error">✗ {Math.max(mine.wrong, view.wrong)}</span>
      </div>
      <div className={`relative flex flex-1 items-center justify-center rounded-3xl bg-white/5 transition ${flash ? (flash.ok ? 'ring-4 ring-success/60' : 'ring-4 ring-error/70') : ''}`}>
        <AnimatePresence mode="popLayout">
          {card ? (
            <motion.div key={index} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 1.2, opacity: 0 }} transition={{ duration: 0.12 }}>
              <ClashWord card={card} className="text-6xl" />
            </motion.div>
          ) : (
            <p className="text-2xl font-bold">All done!</p>
          )}
        </AnimatePresence>
      </div>
      <div className="grid grid-cols-2 gap-3" data-testid="cc-buttons">
        {(card?.order ?? CLASH_COLOURS.map((_, i) => i)).map((i) => {
          const c = CLASH_COLOURS[i];
          // Word rounds show colour only: matching the word to a written label would be too easy.
          const swatchOnly = view.rule === 'word';
          return (
            <motion.button
              key={`${index}-${c.key}`}
              initial={{ scale: 0.85, opacity: 0.4 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.1 }}
              whileTap={{ scale: 0.93 }}
              onPointerDown={answer(i)}
              className={`flex h-24 items-center justify-center gap-2 rounded-3xl font-display text-2xl font-bold text-ink ${swatchOnly ? 'border-4 border-white/15' : 'bg-elevated'}`}
              style={swatchOnly ? { background: c.hex } : undefined}
              aria-label={c.label}
              data-testid={`cc-${c.key}`}
            >
              {!swatchOnly && (
                <>
                  <span className="size-7 rounded-full" style={{ background: c.hex }} />
                  {c.label}
                </>
              )}
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
