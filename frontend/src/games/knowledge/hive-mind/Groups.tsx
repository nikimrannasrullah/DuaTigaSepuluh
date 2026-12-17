import { motion } from 'framer-motion';
import { Crown } from 'lucide-react';
import type { HiveGroup } from '@dts/shared';
import { Avatar } from '../../../components/Avatar';

/** Answer groups. With `onPick`, groups are tappable (merge mode): the selected one is highlighted. */
export function HiveGroups({ groups, selected, onPick, mine, large }: { groups: HiveGroup[]; selected?: string | null; onPick?: (id: string) => void; mine?: string | null; large?: boolean }) {
  return (
    <ul className={`grid gap-2 ${large ? 'sm:grid-cols-2 xl:grid-cols-3' : ''}`}>
      {groups.map((g, i) => {
        const sel = selected === g.id;
        const content = (
          <>
            <div className="flex items-center gap-2">
              <span className={`flex-1 truncate font-display font-bold ${large ? 'text-2xl' : 'text-lg'}`}>{g.label}</span>
              {g.top && <Crown className="size-5 text-yellow" />}
              <span className="rounded-full bg-white/10 px-2.5 py-0.5 font-display font-bold">×{g.members.length}</span>
              {g.points > 0 && <span className="font-bold text-success">+{g.points}</span>}
            </div>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {g.members.map((m) => (
                <span key={m.playerId} className="flex items-center gap-1 rounded-full bg-black/20 py-0.5 pl-0.5 pr-2 text-xs">
                  <Avatar name={m.nickname} color={m.color} size={18} />
                  {m.text !== g.label ? <span className="text-muted">“{m.text}”</span> : <span>{m.nickname}</span>}
                </span>
              ))}
            </div>
          </>
        );
        const cls = `w-full rounded-2xl p-3 text-left transition ${sel ? 'bg-yellow/20 ring-2 ring-yellow' : mine === g.id ? 'bg-cyan/15 ring-1 ring-cyan' : g.top ? 'bg-success/15' : 'bg-white/5'}`;
        return (
          <motion.li key={g.id} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i * 0.04, 0.4) }}>
            {onPick ? (
              <button className={`${cls} active:scale-[0.98]`} onClick={() => onPick(g.id)} data-testid={`hive-group-${i}`}>
                {content}
              </button>
            ) : (
              <div className={cls}>{content}</div>
            )}
          </motion.li>
        );
      })}
    </ul>
  );
}
