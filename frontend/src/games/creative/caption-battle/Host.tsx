import { useEffect, useRef } from 'react';
import type { CaptionBattleHostView } from '@dts/shared';
import type { HostGameProps } from '../../types';
import { useMusic } from '../../../audio/useAudio';
import { getAudio } from '../../../audio/AudioManager';
import { HostRoundLeaderboard } from '../../common/RoundScreens';
import { WriteVoteHostBody } from '../../common/WriteVote';


export function CaptionBattleHost({ view, room, offset }: HostGameProps<CaptionBattleHostView>) {
  const { phase } = view;
  useMusic('creative', phase === 'write' || phase === 'vote' ? 'active' : phase === 'reveal' ? 'reveal' : 'leaderboard', 'caption-battle');
  const last = useRef('');
  useEffect(() => {
    const key = `${view.round}-${phase}`;
    if (key === last.current) return;
    last.current = key;
    if (phase === 'vote') getAudio('host').sfx('timerEnd');
    if (phase === 'reveal') getAudio('host').sfx('winner');
    if (phase === 'leaderboard') getAudio('host').sfx('leaderboard');
  }, [phase, view.round]);
  if (phase === 'leaderboard') return <HostRoundLeaderboard entries={view.leaderboard} last={view.round === view.totalRounds} />;
  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-4 flex items-center justify-between">
        <span className="chip bg-pink/15 font-display text-lg text-pink">Round {view.round} / {view.totalRounds}</span>
        <span className="chip bg-white/5 font-display text-lg">{phase === 'write' ? 'Write a caption' : phase === 'vote' ? 'Vote' : 'Results'}</span>
      </div>
      <div className="card mb-6 flex items-center gap-6 p-6" data-testid="cb-scene">
        <div className="shrink-0 whitespace-nowrap text-7xl leading-none sm:text-8xl">{view.scene.emoji}</div>
        <p className="text-2xl font-semibold leading-snug sm:text-3xl">{view.scene.scenario}</p>
      </div>
      <WriteVoteHostBody view={view} players={room.players} offset={offset} accent="#F472B6" />
    </div>
  );
}
