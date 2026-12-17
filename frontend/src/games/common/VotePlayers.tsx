import { Check } from 'lucide-react';
import { Avatar } from '../../components/Avatar';

export interface VoteOption {
  playerId: string;
  nickname: string;
  color: string;
  /** Extra line under the name, e.g. their clue. */
  detail?: string | null;
}

/** Phone: tap a player to vote for them (never yourself). */
export function VotePlayers({ options, myId, myVote, onVote, disabled }: { options: VoteOption[]; myId: string; myVote: string | null; onVote: (id: string) => void; disabled?: boolean }) {
  return (
    <ul className="grid gap-2">
      {options
        .filter((o) => o.playerId !== myId)
        .map((o) => {
          const picked = myVote === o.playerId;
          return (
            <li key={o.playerId}>
              <button
                disabled={disabled || myVote !== null}
                onClick={() => onVote(o.playerId)}
                className={`flex w-full items-center gap-3 rounded-2xl p-3 text-left transition active:scale-[0.98] ${picked ? 'bg-pink/25 ring-2 ring-pink' : 'bg-white/5'} ${myVote !== null && !picked ? 'opacity-50' : ''}`}
                data-testid={`vote-${o.nickname}`}
              >
                <Avatar name={o.nickname} color={o.color} size={36} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{o.nickname}</span>
                  {o.detail !== undefined && <span className="block truncate text-sm text-muted">{o.detail ?? '(no clue)'}</span>}
                </span>
                {picked && <Check className="size-5 text-pink" />}
              </button>
            </li>
          );
        })}
    </ul>
  );
}
