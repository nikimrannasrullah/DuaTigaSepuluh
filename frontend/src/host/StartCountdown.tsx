import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef } from 'react';
import { useRemaining } from '../hooks/useServerClock';
import { getAudio } from '../audio/AudioManager';

export function StartCountdown({ endsAt, offset, label }: { endsAt: number | null; offset: number; label: string }) {
  const remaining = useRemaining(endsAt, offset, 50);
  const n = Math.ceil(remaining / 1000);
  const last = useRef(0);
  useEffect(() => {
    if (n !== last.current) {
      last.current = n;
      getAudio('host').sfx(n > 0 ? 'finalTick' : 'gameStart');
    }
  }, [n]);
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center">
      <div className="label mb-4">{label}</div>
      <AnimatePresence mode="popLayout">
        <motion.div
          key={n}
          initial={{ scale: 2.2, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.4, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 20 }}
          className="bg-gradient-to-br from-violet via-pink to-cyan bg-clip-text font-display text-[12rem] font-bold leading-none text-transparent"
        >
          {n > 0 ? n : 'GO!'}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
