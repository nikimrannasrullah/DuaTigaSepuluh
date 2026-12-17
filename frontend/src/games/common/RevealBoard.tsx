import { motion } from 'framer-motion';
import { Trophy } from 'lucide-react';
import type { ReactNode } from 'react';
import type { LeaderboardEntry } from '@dts/shared';
import { Leaderboard } from '../../components/Leaderboard';

/** Host: the round's answer/results with the running scoreboard beside it, on one screen. */
export function WithScoreboard({ show, entries, children }: { show: boolean; entries: LeaderboardEntry[]; children: ReactNode }) {
  // Same element tree with or without the scoreboard, so the reveal doesn't remount and replay its animations.
  return (
    <div className={`mx-auto grid gap-8 ${show ? 'max-w-7xl xl:grid-cols-[minmax(0,1fr)_340px]' : ''}`}>
      <div className="min-w-0">{children}</div>
      {show && (
        <motion.aside initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.4 }} className="self-start rounded-3xl bg-white/[0.03] p-4" data-testid="reveal-scoreboard">
          <h2 className="mb-3 flex items-center gap-2 text-2xl font-bold"><Trophy className="size-6 text-yellow" /> Scoreboard</h2>
          <Leaderboard entries={entries} limit={8} compact />
        </motion.aside>
      )}
    </div>
  );
}

/** Phone: total score and place under a round result. */
export function PhoneStanding({ score, rank }: { score: number; rank: number | null }) {
  return (
    <p className="mt-5 text-muted">
      Total <span className="font-semibold text-ink">{score.toLocaleString()}</span> pts{rank ? <> · <span className="font-semibold text-ink">#{rank}</span> overall</> : null}
    </p>
  );
}
