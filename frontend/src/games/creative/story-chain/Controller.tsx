import { BookOpen } from 'lucide-react';
import { WRITE_LIMITS, type StoryChainPlayerView } from '@dts/shared';
import type { ControllerProps } from '../../types';
import { PhoneRank } from '../../common/RoundScreens';
import { WriteVotePhone } from '../../common/WriteVote';
import { StoryText } from './Story';

export function StoryChainController({ view, send, offset, room }: ControllerProps<StoryChainPlayerView>) {
  const s = room.selectedGame?.settings ?? {};
  if (view.phase === 'leaderboard') return <PhoneRank rank={view.rank} score={view.score} color="text-pink" />;
  if (view.phase === 'story') {
    return (
      <div className="flex-1 overflow-y-auto p-5">
        <h2 className="mb-3 flex items-center gap-2 text-2xl font-bold"><BookOpen className="size-6 text-pink" /> {view.title}</h2>
        <StoryText story={view.story} />
      </div>
    );
  }
  return (
    <div className="flex flex-1 flex-col">
      {view.phase === 'write' && (
        <div className="max-h-40 overflow-y-auto border-b border-white/5 px-4 py-3 text-sm text-muted">
          <StoryText story={view.story} limit={2} />
        </div>
      )}
      <WriteVotePhone
        view={view}
        send={send}
        offset={offset}
        writeTime={Number(s.writeTime ?? 60)}
        voteTime={Number(s.voteTime ?? 25)}
        maxLength={WRITE_LIMITS.storyLine}
        placeholder={view.isFinalLine ? 'Write the ending…' : 'What happens next?'}
        writeLabel={view.isFinalLine ? 'The last line' : 'Next line'}
      />
    </div>
  );
}
