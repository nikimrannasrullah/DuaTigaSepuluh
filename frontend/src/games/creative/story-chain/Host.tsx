import { BookOpen } from 'lucide-react';
import { useEffect, useRef } from 'react';
import type { StoryChainHostView } from '@dts/shared';
import type { HostGameProps } from '../../types';
import { useMusic } from '../../../audio/useAudio';
import { getAudio } from '../../../audio/AudioManager';
import { HostRoundLeaderboard } from '../../common/RoundScreens';
import { WriteVoteHostBody } from '../../common/WriteVote';
import { StoryText } from './Story';

export function StoryChainHost({ view, room, offset }: HostGameProps<StoryChainHostView>) {
  const { phase } = view;
  useMusic('creative', phase === 'write' || phase === 'vote' ? 'active' : phase === 'reveal' ? 'reveal' : phase === 'story' ? 'winner' : 'leaderboard', 'story-chain');
  const last = useRef('');
  useEffect(() => {
    const key = `${view.round}-${phase}`;
    if (key === last.current) return;
    last.current = key;
    if (phase === 'vote') getAudio('host').sfx('timerEnd');
    if (phase === 'reveal') getAudio('host').sfx('winner');
    if (phase === 'leaderboard') getAudio('host').sfx('leaderboard');
  }, [phase, view.round]);

  if (phase === 'leaderboard') return <HostRoundLeaderboard entries={view.leaderboard} last={false} />;
  if (phase === 'story') {
    return (
      <div className="mx-auto max-w-4xl" data-testid="sc-final">
        <h1 className="mb-6 flex items-center justify-center gap-3 text-center text-4xl font-bold"><BookOpen className="size-10 text-pink" /> {view.title}</h1>
        <div className="card p-8"><StoryText story={view.story} large /></div>
      </div>
    );
  }
  return (
    <div className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-[1fr_1.2fr]">
      <div className="card p-6">
        <div className="label mb-3 flex items-center gap-1.5"><BookOpen className="size-4" /> The story so far</div>
        <StoryText story={view.story} limit={6} />
      </div>
      <div>
        <div className="mb-4 flex items-center justify-between">
          <span className="chip bg-pink/15 font-display text-lg text-pink">Line {view.round} / {view.totalRounds}</span>
          <span className="chip bg-white/5 font-display text-lg">{phase === 'write' ? (view.isFinalLine ? 'Write the ending!' : 'Write what happens next') : phase === 'vote' ? 'Vote for the best line' : 'The winning line joins the story'}</span>
        </div>
        <WriteVoteHostBody view={view} players={room.players} offset={offset} accent="#F472B6" />
      </div>
    </div>
  );
}
