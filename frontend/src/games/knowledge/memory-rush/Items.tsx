import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { MEMORY_COLORS, type MemoryChallengeKind, type MemoryItem } from '@dts/shared';

/** Shows the things to memorise. Sequences ("order") appear one at a time. */
export function MemoryItems({ items, kind, large = false, sequenceMs }: { items: MemoryItem[]; kind: MemoryChallengeKind; large?: boolean; sequenceMs?: number }) {
  const [shown, setShown] = useState(kind === 'order' ? 0 : items.length);
  useEffect(() => {
    if (kind !== 'order') return setShown(items.length);
    setShown(0);
    const step = sequenceMs ?? 900;
    const t = setInterval(() => setShown((n) => (n >= items.length ? n : n + 1)), step);
    return () => clearInterval(t);
  }, [items, kind, sequenceMs]);

  const size = large ? 'size-28 text-6xl' : 'size-16 text-4xl';
  if (kind === 'order') {
    const current = items[Math.max(0, shown - 1)];
    return (
      <div className="flex flex-col items-center gap-4">
        <motion.div key={shown} initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className={`flex items-center justify-center rounded-3xl bg-white/10 ${large ? 'size-48 text-8xl' : 'size-32 text-7xl'}`}>
          {shown > 0 ? current.symbol : '👀'}
        </motion.div>
        <div className="flex gap-1.5">
          {items.map((_, i) => (
            <span key={i} className={`size-2.5 rounded-full ${i < shown ? 'bg-violet' : 'bg-white/15'}`} />
          ))}
        </div>
      </div>
    );
  }
  return (
    <div className={`mx-auto grid w-fit gap-3 ${items.length > 6 ? 'grid-cols-4' : items.length > 4 ? 'grid-cols-3' : 'grid-cols-2'}`}>
      {items.map((it, i) => (
        <motion.div
          key={i}
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: i * 0.05 }}
          className={`flex items-center justify-center rounded-3xl ${size}`}
          style={{ background: it.color !== 'none' ? MEMORY_COLORS[it.color] : 'rgba(255,255,255,0.08)' }}
        >
          {it.symbol}
        </motion.div>
      ))}
    </div>
  );
}
