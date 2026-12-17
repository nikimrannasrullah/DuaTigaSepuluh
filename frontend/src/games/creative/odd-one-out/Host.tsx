import { motion } from 'framer-motion';
import { Eye, Search, Vote } from 'lucide-react';
import { useEffect, useRef } from 'react';
import type { OddOneOutHostView } from '@dts/shared';
import type { HostGameProps } from '../../types';
import { TimerBar } from '../../../components/TimerBar';
import { Avatar } from '../../../components/Avatar';
import { useMusic } from '../../../audio/useAudio';
import { getAudio } from '../../../audio/AudioManager';
import { AnsweredChips, RevealScoreboardColumn } from '../../common/RoundScreens';

export function OddOneOutHost({ view, room, offset }: HostGameProps<OddOneOutHostView>) {
  const { phase, reveal } = view;
  useMusic('creative', phase === 'reveal' ? 'reveal' : 'active', 'odd-one-out');
  const last = useRef('');
  useEffect(() => {
    const key = `${view.round}-${phase}`;
    if (key === last.current) return;
    last.current = key;
    if (phase === 'reveal') getAudio('host').sfx(reveal?.caught ? 'correct' : 'eliminated');
  }, [phase, view.round, reveal?.caught]);

  const votesFor = (id: string) => reveal?.votes.find((v) => v.playerId === id)?.votes ?? 0;
  const pointsFor = (id: string) => reveal?.points.find((v) => v.playerId === id)?.points ?? 0;

  return (
    <div className={`mx-auto ${phase === 'reveal' ? 'max-w-7xl' : 'max-w-6xl'}`}>
      <div className="mb-4 flex items-center justify-between">
        <span className="chip bg-pink/20 font-display text-lg text-pink">Round {view.round} / {view.totalRounds}</span>
        {phase !== 'reveal' && (
          <span className="font-display text-xl text-muted">
            {(phase === 'clue' ? view.cluedIds : view.votedIds).length} / {view.eligibleCount} {phase === 'clue' ? 'clues in' : 'voted'}
          </span>
        )}
      </div>
      {phase === 'clue' && (
        <div className="text-center">
          <Eye className="mx-auto size-16 text-pink" />
          <h1 className="mt-3 text-5xl font-bold">Check your secret word</h1>
          <p className="mt-3 text-2xl text-muted">One of you has a different word, and doesn’t know it. Type a one-word clue.</p>
          <div className="mx-auto mt-8 max-w-3xl">
            <TimerBar deadline={view.deadline} total={view.clueTime} offset={offset} color="#F472B6" ticks large />
          </div>
          <div className="mt-8">
            <AnsweredChips players={room.players.filter((p) => view.clues.length === 0 || view.clues.some((c) => c.playerId === p.id))} doneIds={view.cluedIds} />
          </div>
        </div>
      )}
      {phase === 'vote' && (
        <>
          <h1 className="flex items-center justify-center gap-3 text-center text-5xl font-bold">
            <Search className="size-10 text-pink" /> Who’s the odd one out?
          </h1>
          <div className="mx-auto mt-6 max-w-3xl">
            <TimerBar deadline={view.deadline} total={view.voteTime} offset={offset} color="#F472B6" ticks large />
          </div>
          <p className="mt-3 text-center text-lg text-muted">Talk it over, then vote on your phone.</p>
          <ClueGrid clues={view.clues} votedIds={view.votedIds} />
        </>
      )}
      {phase === 'reveal' && reveal && (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div>
            <motion.div initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-center">
              <div className="label">{reveal.oddLeft ? 'The odd one left the room' : reveal.caught ? 'Caught!' : 'Got away with it!'}</div>
              <div className="mt-2 flex items-center justify-center gap-3">
                <Avatar name={reveal.oddName} color={reveal.oddColor} size={56} />
                <span className="font-display text-5xl font-bold" data-testid="ooo-odd">{reveal.oddName}</span>
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-3 text-2xl">
                <span className="rounded-2xl bg-white/10 px-4 py-2">Everyone: <b className="text-cyan">{reveal.majorityWord}</b></span>
                <span className="rounded-2xl bg-pink/20 px-4 py-2">{reveal.oddName}: <b className="text-pink">{reveal.oddWord}</b></span>
              </div>
            </motion.div>
            <ul className="mt-6 grid gap-2 sm:grid-cols-2">
              {view.clues.map((c) => (
                <li key={c.playerId} className={`card flex items-center gap-3 p-3 ${c.playerId === reveal.oddId ? 'ring-2 ring-pink' : ''}`}>
                  <Avatar name={c.nickname} color={c.color} size={32} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{c.nickname}</span>
                    <span className="block truncate text-muted">“{c.clue ?? '…'}”</span>
                  </span>
                  <span className="flex items-center gap-1 text-muted"><Vote className="size-4" />{votesFor(c.playerId)}</span>
                  {pointsFor(c.playerId) > 0 && <span className="font-bold text-success">+{pointsFor(c.playerId)}</span>}
                </li>
              ))}
            </ul>
          </div>
          <RevealScoreboardColumn entries={view.leaderboard} last={view.round === view.totalRounds} />
        </div>
      )}
    </div>
  );
}

function ClueGrid({ clues, votedIds }: { clues: OddOneOutHostView['clues']; votedIds: string[] }) {
  return (
    <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {clues.map((c, i) => (
        <motion.li key={c.playerId} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }} className="card flex items-center gap-3 p-4">
          <Avatar name={c.nickname} color={c.color} size={40} />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm text-muted">{c.nickname}{votedIds.includes(c.playerId) ? ' · voted' : ''}</span>
            <span className="block truncate font-display text-3xl font-bold">{c.clue ?? <span className="text-muted">no clue</span>}</span>
          </span>
        </motion.li>
      ))}
    </ul>
  );
}
