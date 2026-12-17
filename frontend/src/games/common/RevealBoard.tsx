import type { ReactNode } from 'react';
import type { LeaderboardEntry } from '@dts/shared';
import { RevealScoreboardColumn } from './RoundScreens';

/**
 * Host: lays a round's answer/results out with the running scoreboard beside it, on one screen.
 * The element tree is the same with or without the scoreboard, so the reveal doesn't remount and replay its animations.
 */
export function WithScoreboard({ show, entries, last, children }: { show: boolean; entries: LeaderboardEntry[]; last?: boolean; children: ReactNode }) {
  return (
    <div className={`mx-auto grid gap-8 ${show ? 'max-w-7xl xl:grid-cols-[minmax(0,1fr)_340px]' : ''}`}>
      <div className="min-w-0">{children}</div>
      {show && (
        <div className="self-start">
          <RevealScoreboardColumn entries={entries} last={last} limit={8} />
        </div>
      )}
    </div>
  );
}
