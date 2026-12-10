import { useEffect, useRef } from 'react';
import { useRemaining } from '../hooks/useServerClock';
import { getAudio } from '../audio/AudioManager';

/** Countdown bar + seconds. Plays ticks for the last seconds on the host. */
export function TimerBar({ deadline, total, offset, color = '#22D3EE', ticks = false, large = false }: { deadline: number | null; total: number; offset: number; color?: string; ticks?: boolean; large?: boolean }) {
  const remaining = useRemaining(deadline, offset);
  const secs = Math.ceil(remaining / 1000);
  const lastTick = useRef<number | null>(null);
  useEffect(() => {
    if (!ticks || !deadline || remaining <= 0) return;
    if (secs <= 5 && secs !== lastTick.current) {
      lastTick.current = secs;
      getAudio('host').sfx(secs <= 3 ? 'finalTick' : 'tick');
    }
  }, [secs, ticks, deadline, remaining]);
  const pct = total > 0 ? Math.min(100, (remaining / (total * 1000)) * 100) : 0;
  const urgent = secs <= 5 && remaining > 0;
  return (
    <div className="flex items-center gap-4">
      <div className={`relative flex-1 overflow-hidden rounded-full bg-white/10 ${large ? 'h-4' : 'h-2.5'}`}>
        <div className="absolute inset-y-0 left-0 rounded-full transition-[width] duration-100 ease-linear" style={{ width: `${pct}%`, background: urgent ? '#F87171' : color }} />
      </div>
      <span className={`font-display font-bold tabular-nums ${large ? 'w-16 text-4xl' : 'w-10 text-xl'} text-right ${urgent ? 'text-error' : ''}`}>{deadline ? secs : '–'}</span>
    </div>
  );
}
