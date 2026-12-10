import { Droplet, Lightbulb } from 'lucide-react';

export function WordHint({ hint, large = false }: { hint: string[]; large?: boolean }) {
  if (hint.length === 0) return null;
  return (
    <div className={`flex flex-wrap justify-center gap-x-1.5 gap-y-2 font-display font-bold ${large ? 'text-4xl' : 'text-2xl'}`} aria-label={`Word with ${hint.filter((c) => c !== ' ').length} letters`}>
      {hint.map((ch, i) =>
        ch === ' ' ? (
          <span key={i} className={large ? 'w-6' : 'w-4'} />
        ) : (
          <span key={i} className={`inline-flex ${large ? 'w-9 border-b-4' : 'w-6 border-b-[3px]'} justify-center border-pink/70 pb-0.5 uppercase`}>
            {ch === '_' ? ' ' : ch}
          </span>
        ),
      )}
    </div>
  );
}

/** The subtle clue about the word, shown to guessers and on the big screen. */
export function WordClue({ clue, large = false }: { clue: string | null; large?: boolean }) {
  if (!clue) return null;
  return (
    <div className={`flex items-center justify-center gap-2 text-center text-muted ${large ? 'text-xl' : 'text-sm'}`} data-testid="word-clue">
      <Lightbulb className={`shrink-0 text-yellow ${large ? 'size-6' : 'size-4'}`} aria-hidden />
      <span>
        <span className="font-semibold text-ink">Hint: </span>
        {clue}
      </span>
    </div>
  );
}

/** Limited-ink meter: one drop per line the artist may still draw. */
export function InkMeter({ limit, used, large = false }: { limit: number | null; used: number; large?: boolean }) {
  if (limit === null) return null;
  const left = Math.max(0, limit - used);
  return (
    <div className={`flex items-center justify-center gap-2 ${large ? 'text-lg' : 'text-sm'}`} data-testid="ink-meter" aria-label={`${left} of ${limit} lines left`}>
      <span className="font-display font-bold text-cyan">Limited ink!</span>
      <span className="flex gap-0.5">
        {Array.from({ length: limit }, (_, i) => (
          <Droplet key={i} className={`${large ? 'size-6' : 'size-4'} ${i < left ? 'fill-cyan text-cyan' : 'text-white/20'}`} />
        ))}
      </span>
      <span className="text-muted">{left} line{left === 1 ? '' : 's'} left</span>
    </div>
  );
}
