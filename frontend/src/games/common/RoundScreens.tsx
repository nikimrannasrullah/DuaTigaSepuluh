import { motion } from 'framer-motion';
import { Check } from 'lucide-react';
import type { LeaderboardEntry, PlayerPublic } from '@dts/shared';
import { Leaderboard } from '../../components/Leaderboard';
import { Avatar } from '../../components/Avatar';

/** Host: between-round leaderboard. */
export function HostRoundLeaderboard({ entries, last, title = 'Leaderboard' }: { entries: LeaderboardEntry[]; last: boolean; title?: string }) {
  return (
    <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className="mx-auto max-w-3xl">
      <h2 className="mb-6 text-center text-4xl font-bold">{title}</h2>
      <Leaderboard entries={entries} limit={10} />
      {last && <p className="mt-6 text-center text-muted">Final results coming up…</p>}
    </motion.div>
  );
}

/** Phone: rank between rounds. */
export function PhoneRank({ rank, score, color = 'text-violet' }: { rank: number | null; score: number; color?: string }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
      <div className="label">Your rank</div>
      <div className={`font-display text-8xl font-bold ${color}`}>#{rank ?? '–'}</div>
      <div className="mt-2 text-xl text-muted">{score.toLocaleString()} points</div>
    </div>
  );
}

/** Host: row of player chips that light up once a player has answered. */
export function AnsweredChips({ players, doneIds }: { players: PlayerPublic[]; doneIds: string[] }) {
  return (
    <div className="flex flex-wrap justify-center gap-2">
      {players.map((p) => {
        const done = doneIds.includes(p.id);
        return (
          <motion.div key={p.id} animate={done ? { y: [0, -8, 0] } : {}} className={`flex items-center gap-2 rounded-full py-1 pl-1 pr-3 ${done ? 'bg-success/20' : 'bg-white/5 opacity-50'}`}>
            <Avatar name={p.nickname} color={p.color} size={28} />
            <span className="text-sm font-semibold">{p.nickname}</span>
            {done && <Check className="size-4 text-success" />}
          </motion.div>
        );
      })}
    </div>
  );
}

/** Phone: waiting card after submitting. */
export function PhoneWaiting({ icon, title, detail }: { icon: React.ReactNode; title: string; detail?: string | null }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
      {icon}
      <p className="mt-3 text-2xl font-bold">{title}</p>
      {detail && <p className="mt-1 max-w-xs break-words text-muted">“{detail}”</p>}
      <p className="mt-6 text-sm text-muted">Waiting for everyone else…</p>
    </div>
  );
}
