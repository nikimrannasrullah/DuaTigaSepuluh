import { useEffect, useState } from 'react';
import { PATTERN_PADS } from '@dts/shared';

/** Which pad is lit right now while a pattern plays back (server-timed, so all screens stay in step). */
export function usePlayback(sequence: number[] | null, startsAt: number | null, stepMs: number, offset: number, active: boolean): number | null {
  const [lit, setLit] = useState<number | null>(null);
  useEffect(() => {
    if (!active || !sequence || !startsAt) return setLit(null);
    const id = setInterval(() => {
      const t = Date.now() + offset - startsAt;
      const i = Math.floor(t / stepMs);
      const within = t - i * stepMs < stepMs * 0.7;
      setLit(t >= 0 && i < sequence.length && within ? sequence[i] * 100 + i : null);
    }, 40);
    return () => clearInterval(id);
  }, [sequence, startsAt, stepMs, offset, active]);
  return lit;
}

/** `lit` encodes pad*100 + step so the same pad twice in a row still flashes twice. */
export function Pads({ lit, onPress, disabled, large = false }: { lit: number | null; onPress?: (pad: number) => void; disabled?: boolean; large?: boolean }) {
  const litPad = lit === null ? null : Math.floor(lit / 100);
  return (
    <div className={`mx-auto grid aspect-square w-full grid-cols-2 gap-3 ${large ? 'max-w-[min(60vh,32rem)]' : 'max-w-[min(100%,52vh)]'}`}>
      {PATTERN_PADS.map((p, i) => {
        const on = litPad === i;
        return (
          <button
            key={`${p.key}-${on ? lit : 'off'}`}
            disabled={disabled || !onPress}
            onPointerDown={(e) => {
              e.preventDefault();
              onPress?.(i);
            }}
            className="rounded-[2rem] transition-[filter,transform] duration-100 active:scale-95 disabled:cursor-default"
            style={{ background: p.color, filter: on ? 'brightness(1.35) saturate(1.2)' : 'brightness(0.45)', boxShadow: on ? `0 0 60px ${p.color}` : 'none', transform: on ? 'scale(1.03)' : undefined }}
            aria-label={p.key}
            data-testid={`pad-${i}`}
          />
        );
      })}
    </div>
  );
}
