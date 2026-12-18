import { CLASH_COLOURS, type ClashCard, type ColourClashRule } from '@dts/shared';

export const RULE_LABEL: Record<ColourClashRule, string> = { ink: 'Tap the PAINT colour', word: 'Tap the colour the WORD names' };

/** A colour word painted in a (usually different) colour. */
export function ClashWord({ card, className = '' }: { card: ClashCard; className?: string }) {
  return (
    <div className={`font-display font-black tracking-wide ${className}`} style={{ color: CLASH_COLOURS[card.ink].hex }}>
      {CLASH_COLOURS[card.word].label}
    </div>
  );
}
