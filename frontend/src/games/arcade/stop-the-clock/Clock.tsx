import { useEffect, useState } from 'react';

/** Live stopwatch display that hides itself once `visibleMs` has passed. */
export function RunningClock({ startedAt, offset, visibleMs, className = '' }: { startedAt: number | null; offset: number; visibleMs: number; className?: string }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!startedAt) return;
    let raf = 0;
    const loop = () => {
      setNow(Date.now());
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [startedAt]);
  if (!startedAt) return null;
  const elapsed = Math.max(0, now + offset - startedAt);
  const hidden = elapsed > visibleMs;
  return <div className={`font-display font-bold tabular-nums ${className}`} data-testid="sc-clock">{hidden ? '?.??' : (elapsed / 1000).toFixed(2)}</div>;
}

export const secs = (ms: number) => (ms / 1000).toFixed(2);
