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
