import { motion } from 'framer-motion';
import { Crown, Vote } from 'lucide-react';
import { useState } from 'react';
import type { MostLikelyPlayerView } from '@dts/shared';
import { PhoneStanding } from '../../common/RevealBoard';
import type { ControllerProps } from '../../types';
import { TimerBar } from '../../../components/TimerBar';
import { Avatar } from '../../../components/Avatar';
import { getAudio } from '../../../audio/AudioManager';
import { PhoneWaiting } from '../../common/RoundScreens';

export function MostLikelyController({ view, send, offset, room }: ControllerProps<MostLikelyPlayerView>) {
  const total = Number(room.selectedGame?.settings.voteTime ?? 15);
  const [pending, setPending] = useState(false);
  const audio = getAudio('controller');

  if (view.phase === 'reveal') {
    const r = view.result;
    return (
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className={`m-4 flex flex-1 flex-col items-center justify-center rounded-3xl px-6 text-center ${r?.withCrowd ? 'bg-success/15' : 'bg-white/5'}`} data-testid="ml-result">
        <Crown className="size-14 fill-yellow text-yellow" />
        <p className="mt-2 text-lg text-muted">The room picked</p>
        <h2 className="text-3xl font-bold">{r?.winners.length ? r.winners.join(' & ') : 'nobody'}</h2>
        <p className="mt-4 text-xl">{r?.withCrowd ? 'You sided with the crowd!' : view.myVote ? 'You went your own way.' : 'No vote this time.'}</p>
        {!!r?.votesForMe && <p className="mt-1 text-muted">{r.votesForMe} {r.votesForMe === 1 ? 'person' : 'people'} voted for you 👀</p>}
        <div className="mt-3 font-display text-4xl font-bold text-success">+{r?.points ?? 0}</div>
        <PhoneStanding score={view.score} rank={view.rank} />
      </motion.div>
    );
  }
  if (view.myVote) {
    const who = view.candidates.find((c) => c.playerId === view.myVote);
    return <PhoneWaiting icon={<Vote className="size-12 text-pink" />} title="Vote locked in" detail={who?.nickname} />;
  }
  const vote = async (target: string) => {
    if (pending) return;
    setPending(true);
    audio.sfx('submit');
    audio.vibrate(20);
    await send('vote', { round: view.round, target });
    setPending(false);
  };
  return (
    <div className="flex flex-1 flex-col gap-3 p-4">
      <TimerBar deadline={view.deadline} total={total} offset={offset} color="#F472B6" />
      <p className="text-center text-xl font-semibold leading-snug">{view.prompt}</p>
      <div className="grid flex-1 auto-rows-min grid-cols-2 gap-2 overflow-y-auto">
        {view.candidates.map((c, i) => (
          <button key={c.playerId} disabled={pending} onClick={() => vote(c.playerId)} className="card flex items-center gap-2 p-3 text-left font-semibold active:scale-95" data-testid={`ml-vote-${i}`}>
            <Avatar name={c.nickname} color={c.color} size={32} />
            <span className="truncate">{c.nickname}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
