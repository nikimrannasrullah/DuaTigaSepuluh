import { Check, Shuffle } from 'lucide-react';

/** The Mixed Mode entry sits above the collection tabs, since it spans every collection. */
export function MixedModeCard({ active, onPick, compact = false }: { active: boolean; onPick: () => void; compact?: boolean }) {
  return (
    <button
      onClick={onPick}
      className={`relative mb-5 flex w-full items-center gap-4 overflow-hidden rounded-2xl border text-left transition ${compact ? 'p-3' : 'p-4'} ${active ? 'border-transparent bg-white/[0.06] ring-2 ring-yellow' : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.06]'}`}
      data-testid="pick-mixed"
    >
      <div className="absolute inset-0 bg-gradient-to-r from-[#8B5CF6] via-[#F472B6] to-[#22D3EE] opacity-10" />
      <div className={`relative inline-flex shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#8B5CF6] via-[#F472B6] to-[#22D3EE] ${compact ? 'size-11' : 'size-14'}`}>
        <Shuffle className={`${compact ? 'size-6' : 'size-7'} text-bg`} />
      </div>
      <div className="relative min-w-0 flex-1">
        <div className={`font-display font-bold ${compact ? 'text-lg' : 'text-xl'}`}>Mixed Mode</div>
        <div className="text-sm text-muted">Pick any games. Every round is a random one, with one scoreboard for the whole mix.</div>
      </div>
      {active && <Check className="relative size-6 shrink-0 text-yellow" />}
    </button>
  );
}
