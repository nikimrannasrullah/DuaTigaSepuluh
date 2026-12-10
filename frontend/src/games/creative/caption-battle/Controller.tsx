import { WRITE_LIMITS, type CaptionBattlePlayerView } from '@dts/shared';
import type { ControllerProps } from '../../types';
import { PhoneRank } from '../../common/RoundScreens';
import { WriteVotePhone } from '../../common/WriteVote';

export function CaptionBattleController({ view, send, offset, room }: ControllerProps<CaptionBattlePlayerView>) {
  const s = room.selectedGame?.settings ?? {};
  if (view.phase === 'leaderboard') return <PhoneRank rank={view.rank} score={view.score} color="text-pink" />;
  return (
    <div className="flex flex-1 flex-col">
      {view.phase === 'write' && (
        <div className="flex items-center gap-3 px-4 pt-4">
          <span className="shrink-0 whitespace-nowrap text-4xl">{view.scene.emoji}</span>
          <p className="text-sm leading-snug text-muted">{view.scene.scenario}</p>
        </div>
      )}
      <WriteVotePhone view={view} send={send} offset={offset} writeTime={Number(s.writeTime ?? 60)} voteTime={Number(s.voteTime ?? 25)} maxLength={WRITE_LIMITS.caption} placeholder="Your funniest caption…" writeLabel="Your caption" />
    </div>
  );
}
