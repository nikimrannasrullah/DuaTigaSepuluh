import { AnimatePresence, motion } from 'framer-motion';
import { ArrowDown, ArrowUp, Crown } from 'lucide-react';
import type { LeaderboardEntry } from '@dts/shared';
import { Avatar } from './Avatar';

/** Animated leaderboard: rows slide when ranks change, with movement arrows and round deltas. */
export function Leaderboard({ entries, limit = 10, highlightId, compact = false }: { entries: LeaderboardEntry[]; limit?: number; highlightId?: string; compact?: boolean }) {
  const shown = entries.slice(0, limit);
  return (
    <ol className="space-y-2">
      <AnimatePresence initial={false}>
        {shown.map((e) => {
          const moved = e.previousRank !== undefined ? e.previousRank - e.rank : 0;
          return (
            <motion.li
              layout
              key={e.playerId}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              className={`flex items-center gap-3 rounded-2xl ${compact ? 'px-3 py-2' : 'px-4 py-3'} ${e.playerId === highlightId ? 'bg-purple/25 ring-2 ring-violet' : 'bg-white/5'}`}
            >
              <span className={`w-8 text-center font-display font-bold ${compact ? 'text-lg' : 'text-2xl'} ${e.rank === 1 ? 'text-yellow' : e.rank === 2 ? 'text-[#CBD5E1]' : e.rank === 3 ? 'text-warning' : 'text-muted'}`}>
                {e.rank === 1 && e.score > 0 ? <Crown className="mx-auto size-6" /> : e.rank}
              </span>
              <Avatar name={e.nickname} color={e.color} size={compact ? 30 : 40} />
              <span className={`flex-1 truncate font-semibold ${compact ? 'text-base' : 'text-xl'}`}>{e.nickname}</span>
              {moved > 0 && <ArrowUp className="size-5 text-success" aria-label={`up ${moved}`} />}
              {moved < 0 && <ArrowDown className="size-5 text-error" aria-label={`down ${-moved}`} />}
              {!!e.delta && <span className={`text-sm font-bold ${e.delta > 0 ? 'text-success' : 'text-error'}`}>{e.delta > 0 ? `+${e.delta}` : e.delta}</span>}
              <span className={`font-display font-bold tabular-nums ${compact ? 'text-lg' : 'text-2xl'}`}>{e.score.toLocaleString()}</span>
            </motion.li>
          );
        })}
      </AnimatePresence>
    </ol>
  );
}
