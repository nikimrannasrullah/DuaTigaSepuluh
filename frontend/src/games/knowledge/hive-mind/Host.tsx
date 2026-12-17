import { Merge, Users } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { HiveMindHostView } from '@dts/shared';
import type { HostGameProps } from '../../types';
import { TimerBar } from '../../../components/TimerBar';
import { useMusic } from '../../../audio/useAudio';
import { getAudio } from '../../../audio/AudioManager';
import { AnsweredChips, RevealScoreboardColumn } from '../../common/RoundScreens';
import { HiveGroups } from './Groups';

export function HiveMindHost({ view, room, offset, action }: HostGameProps<HiveMindHostView>) {
  const { phase } = view;
  useMusic('knowledge', phase === 'answer' ? 'active' : 'reveal', 'hive-mind');
  const [picked, setPicked] = useState<string | null>(null);
  const last = useRef('');
  useEffect(() => {
    const key = `${view.round}-${phase}`;
    if (key === last.current) return;
    last.current = key;
    setPicked(null);
    if (phase === 'reveal') getAudio('host').sfx('correct');
  }, [phase, view.round]);

  // The host screen can merge too (click one group, then the group it belongs with).
  const pick = (id: string) => {
    if (!picked) return setPicked(id);
    if (picked !== id) void action('merge', { from: picked, into: id });
    setPicked(null);
  };

  return (
    <div className={`mx-auto ${phase === 'reveal' ? 'max-w-7xl' : 'max-w-6xl'}`}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <span className="chip bg-purple/20 font-display text-lg text-violet">Prompt {view.round} / {view.totalRounds}</span>
        {phase === 'answer' && <span className="font-display text-xl text-muted">{view.answeredIds.length} / {view.eligibleCount} answered</span>}
      </div>
      <h1 className="text-center text-5xl font-bold leading-tight" data-testid="hm-prompt">{view.prompt}</h1>
      {phase === 'answer' && (
        <>
          <div className="mx-auto mt-8 max-w-3xl">
            <TimerBar deadline={view.deadline} total={view.answerTime} offset={offset} color="#FACC15" ticks large />
          </div>
          <p className="mt-6 flex items-center justify-center gap-2 text-2xl text-muted">
            <Users className="size-6" /> Write what you think MOST people will say
          </p>
          <div className="mt-8">
            <AnsweredChips players={room.players} doneIds={view.answeredIds} />
          </div>
        </>
      )}
      {phase === 'review' && (
        <>
          <div className="mx-auto mt-6 max-w-3xl">
            <TimerBar deadline={view.deadline} total={view.reviewTime} offset={offset} color="#FACC15" />
          </div>
          <p className="mt-4 flex items-center justify-center gap-2 text-xl text-muted">
            <Merge className="size-5 text-yellow" />
            {view.leaderName ?? 'The leader'} can merge answers that mean the same thing{picked ? '. Now click the group to merge into.' : '.'}
          </p>
          <div className="mt-6">
            <HiveGroups groups={view.groups} selected={picked} onPick={pick} large />
          </div>
        </>
      )}
      {phase === 'reveal' && (
        <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <HiveGroups groups={view.groups} large />
          <RevealScoreboardColumn entries={view.leaderboard} last={view.round === view.totalRounds} />
        </div>
      )}
    </div>
  );
}
