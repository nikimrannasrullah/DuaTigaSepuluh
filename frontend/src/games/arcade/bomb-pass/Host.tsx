import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import type { BombPassHostView } from '@dts/shared';
import type { HostGameProps } from '../../types';
import { Avatar } from '../../../components/Avatar';
import { useMusic } from '../../../audio/useAudio';
import { getAudio } from '../../../audio/AudioManager';
import { RevealScoreboard } from '../../common/RoundScreens';

/** 0 → 1 as the bomb has been lit longer (the real fuse stays secret). */
export function useHeat(litAt: number | null, offset: number, live: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!live) return;
    const id = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(id);
  }, [live]);
  if (!litAt || !live) return 0;
  return Math.min(1, Math.max(0, (now + offset - litAt) / 50000));
}

export function BombPassHost({ view, offset }: HostGameProps<BombPassHostView>) {
  const { phase, holder, question, boom } = view;
  const live = phase === 'live';
  useMusic('arcade', live ? 'active' : 'reveal', 'bomb-pass');
  const heat = useHeat(view.litAt, offset, live);
  const heatRef = useRef(heat);
  heatRef.current = heat;

  // Ticking speeds up the longer the bomb has been lit.
  useEffect(() => {
    if (!live) return;
    let stop = false;
    let id: ReturnType<typeof setTimeout>;
    const tick = () => {
      if (stop) return;
      getAudio('host').sfx('fuse');
      id = setTimeout(tick, 650 - 480 * heatRef.current);
    };
    tick();
    return () => {
      stop = true;
      clearTimeout(id);
    };
  }, [live, view.round]);

  const last = useRef('');
  useEffect(() => {
    const key = `${view.round}-${phase}-${view.passes}`;
    if (key === last.current) return;
    last.current = key;
    if (phase === 'boom') getAudio('host').sfx('explode');
    else if (view.passes > 0) getAudio('host').sfx('submit');
  }, [phase, view.round, view.passes]);

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-4 flex items-center justify-between">
        <span className="chip bg-cyan/20 font-display text-lg text-cyan">Bomb {view.round} / {view.totalRounds}</span>
        {live && <span className="font-display text-xl text-muted">{view.passes} pass{view.passes === 1 ? '' : 'es'}</span>}
      </div>
      <AnimatePresence mode="wait">
        {live ? (
          <motion.div key={`live-${view.round}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-center">
            <motion.div
              animate={{ rotate: [-4 - heat * 10, 4 + heat * 10], scale: [1, 1 + 0.05 + heat * 0.1] }}
              transition={{ duration: 0.5 - heat * 0.35, repeat: Infinity, repeatType: 'mirror' }}
              className="inline-block text-[10rem] leading-none"
              style={{ filter: `drop-shadow(0 0 ${10 + heat * 40}px rgba(248,113,113,${0.3 + heat * 0.6}))` }}
            >
              💣
            </motion.div>
            {holder && (
              <motion.div key={holder.playerId + view.passes} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="mt-4 flex items-center justify-center gap-3">
                <Avatar name={holder.nickname} color={holder.color} size={56} />
                <span className="font-display text-5xl font-bold" data-testid="bp-holder">{holder.nickname}</span>
                <span className="text-3xl text-muted">has the bomb!</span>
              </motion.div>
            )}
            {question && (
              <div className="mx-auto mt-8 max-w-3xl">
                <p className="text-3xl font-semibold">{question.text}</p>
                <div className="mt-4 flex flex-wrap justify-center gap-3">
                  {question.choices.map((c) => (
                    <span key={c} className="rounded-2xl bg-white/10 px-5 py-2 font-display text-2xl">{c}</span>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        ) : (
          <motion.div key={`boom-${view.round}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center">
            <motion.div initial={{ scale: 0.3 }} animate={{ scale: [0.3, 1.4, 1] }} transition={{ duration: 0.6 }} className="text-[9rem] leading-none">
              💥
            </motion.div>
            {boom?.loser && (
              <div className="mt-2 flex items-center justify-center gap-3">
                <Avatar name={boom.loser.nickname} color={boom.loser.color} size={48} />
                <span className="font-display text-5xl font-bold text-error" data-testid="bp-loser">{boom.loser.nickname}</span>
                <span className="text-3xl text-muted">was holding it!</span>
              </div>
            )}
            <p className="mt-3 text-xl text-muted">Everyone else survives: <b className="text-success">+{boom?.survivorPoints ?? 0}</b></p>
            <RevealScoreboard className="mx-auto mt-6 max-w-4xl text-left" entries={view.leaderboard} last={view.round === view.totalRounds} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
