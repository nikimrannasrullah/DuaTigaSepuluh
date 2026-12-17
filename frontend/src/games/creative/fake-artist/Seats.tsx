import { Brush } from 'lucide-react';
import type { FakeArtistSeat } from '@dts/shared';
import { Avatar } from '../../../components/Avatar';

/** Drawing order, with the current artist highlighted and each player's line colour. */
export function Seats({ seats, turnId, large }: { seats: FakeArtistSeat[]; turnId: string | null; large?: boolean }) {
  return (
    <ul className={`flex flex-wrap gap-2 ${large ? '' : 'justify-center'}`}>
      {seats.map((s) => {
        const on = s.playerId === turnId;
        return (
          <li key={s.playerId} className={`flex items-center gap-1.5 rounded-full py-1 pl-1 pr-3 transition ${on ? 'scale-105 bg-white/15 ring-2' : 'bg-white/5'}`} style={on ? { boxShadow: `0 0 0 2px ${s.color}` } : undefined}>
            <Avatar name={s.nickname} color={s.color} size={large ? 28 : 22} />
            <span className={`font-semibold ${large ? '' : 'text-sm'}`}>{s.nickname}</span>
            <span className="h-1.5 w-4 rounded-full" style={{ background: s.color }} />
            {on && <Brush className="size-4 animate-pulse" />}
          </li>
        );
      })}
    </ul>
  );
}
