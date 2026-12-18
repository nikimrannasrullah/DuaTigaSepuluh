import { Film, MapPin, MessageSquareQuote, Music, ScrollText, UtensilsCrossed, type LucideIcon } from 'lucide-react';
import type { EmojiPuzzlePublic } from '@dts/shared';

const CATEGORY: Record<string, { icon: LucideIcon; label: string; tint: string }> = {
  Movies: { icon: Film, label: 'Movie', tint: 'bg-pink/20 text-pink' },
  Songs: { icon: Music, label: 'Song', tint: 'bg-cyan/20 text-cyan' },
  Peribahasa: { icon: ScrollText, label: 'Peribahasa', tint: 'bg-yellow/20 text-yellow' },
  Phrases: { icon: MessageSquareQuote, label: 'Phrase / idiom', tint: 'bg-violet/20 text-violet' },
  Food: { icon: UtensilsCrossed, label: 'Food & drink', tint: 'bg-warning/20 text-warning' },
  Places: { icon: MapPin, label: 'Place', tint: 'bg-success/20 text-success' },
};

/** The category, front and centre: knowing it is a peribahasa rather than a movie is half the puzzle. */
export function CategoryBanner({ puzzle, large = false }: { puzzle: EmojiPuzzlePublic; large?: boolean }) {
  const c = CATEGORY[puzzle.category] ?? { icon: ScrollText, label: puzzle.category, tint: 'bg-white/10 text-ink' };
  const words = puzzle.hint.join('').split(/\s+/).filter(Boolean).length;
  return (
    <div className="flex flex-col items-center gap-1 text-center" data-testid="ed-category">
      <span className={`inline-flex items-center gap-2 rounded-full font-display font-bold uppercase tracking-wider ${c.tint} ${large ? 'px-6 py-2 text-3xl' : 'px-4 py-1 text-base'}`}>
        <c.icon className={large ? 'size-8' : 'size-5'} aria-hidden />
        {c.label}
      </span>
      <span className={`text-muted ${large ? 'text-xl' : 'text-xs'}`}>
        {puzzle.prompt} · {words} word{words === 1 ? '' : 's'}, {puzzle.letters} letter{puzzle.letters === 1 ? '' : 's'}
      </span>
    </div>
  );
}

/** One blank per letter, grouped so a word never breaks across lines. Revealed letters pop in. */
export function AnswerBlanks({ hint, large = false }: { hint: string[]; large?: boolean }) {
  const words: { ch: string; i: number }[][] = [[]];
  hint.forEach((ch, i) => (ch === ' ' ? words.push([]) : words[words.length - 1].push({ ch, i })));
  const long = hint.length > 28;
  const slot = large ? (long ? 'w-7 text-3xl border-b-4' : 'w-10 text-5xl border-b-4') : long ? 'w-4 text-base border-b-2' : 'w-6 text-2xl border-b-[3px]';
  return (
    <div className={`flex flex-wrap justify-center font-display font-bold ${large ? 'gap-x-8 gap-y-4' : 'gap-x-3 gap-y-2'}`} data-testid="ed-blanks">
      {words.filter((w) => w.length).map((w, k) => (
        <span key={k} className={`inline-flex whitespace-nowrap ${large ? 'gap-1.5' : 'gap-0.5'}`}>
          {w.map(({ ch, i }) =>
            /[\p{L}\p{N}_]/u.test(ch) ? (
              <span key={i} className={`inline-flex justify-center pb-0.5 uppercase ${slot} ${ch === '_' ? 'border-violet/70' : 'border-yellow text-yellow'}`}>
                {ch === '_' ? ' ' : ch}
              </span>
            ) : (
              <span key={i} className={large ? (long ? 'text-3xl' : 'text-5xl') : long ? 'text-base' : 'text-2xl'}>{ch}</span>
            ),
          )}
        </span>
      ))}
    </div>
  );
}
