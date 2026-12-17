import { motion } from 'framer-motion';
import { Check, Lock, Merge, Send } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { HIVE_MAX_ANSWER, type HiveMindPlayerView } from '@dts/shared';
import type { ControllerProps } from '../../types';
import { TimerBar } from '../../../components/TimerBar';
import { Button } from '../../../components/Button';
import { getAudio } from '../../../audio/AudioManager';
import { PhoneRankLine, PhoneWaiting } from '../../common/RoundScreens';
import { HiveGroups } from './Groups';

export function HiveMindController({ view, send, offset, room }: ControllerProps<HiveMindPlayerView>) {
  const answerTime = Number(room.selectedGame?.settings.answerTime ?? 25);
  const reviewTime = Number(room.selectedGame?.settings.reviewTime ?? 20);
  const [text, setText] = useState('');
  const [pending, setPending] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const audio = getAudio('controller');
  useEffect(() => {
    setText('');
    setPicked(null);
  }, [view.round, view.phase]);
  const lastKey = useRef('');
  useEffect(() => {
    const key = `${view.round}-${view.phase}`;
    if (key === lastKey.current || view.phase !== 'reveal') return;
    lastKey.current = key;
    audio.sfx(view.myPoints > 0 ? 'correct' : 'wrong');
  }, [view.round, view.phase, view.myPoints, audio]);

  if (view.phase === 'reveal') {
    const g = view.groups.find((x) => x.id === view.myGroupId);
    return (
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="flex flex-1 flex-col items-center justify-center px-6 text-center" data-testid="hm-result">
        <div className="label">Your answer</div>
        <div className="font-display text-3xl font-bold">{view.myAnswer ?? '—'}</div>
        {g && <p className="mt-2 text-lg text-muted">{g.members.length === 1 ? 'Nobody else said it' : `${g.members.length - 1} other${g.members.length === 2 ? '' : 's'} said it too`}</p>}
        <div className={`mt-4 font-display text-4xl font-bold ${view.myPoints ? 'text-success' : 'text-muted'}`}>+{view.myPoints}</div>
        <PhoneRankLine rank={view.rank} score={view.score} />
      </motion.div>
    );
  }

  if (view.phase === 'review') {
    if (!view.isLeader) {
      return (
        <div className="flex flex-1 flex-col gap-3 p-4">
          <TimerBar deadline={view.deadline} total={reviewTime} offset={offset} color="#FACC15" />
          <p className="text-center text-muted">The room leader is merging answers that mean the same thing…</p>
          <HiveGroups groups={view.groups} mine={view.myGroupId} />
        </div>
      );
    }
    const pick = (id: string) => {
      audio.sfx('click');
      if (!picked) return setPicked(id);
      if (picked !== id) void send('merge', { round: view.round, from: picked, into: id });
      setPicked(null);
    };
    return (
      <div className="flex flex-1 flex-col gap-3 p-4" data-testid="hm-merge">
        <TimerBar deadline={view.deadline} total={reviewTime} offset={offset} color="#FACC15" />
        <p className="flex items-center gap-2 text-sm">
          <Merge className="size-5 shrink-0 text-yellow" />
          {picked ? 'Now tap the group it belongs with.' : 'Same answer written differently? Tap one group, then the group to merge it into.'}
        </p>
        <HiveGroups groups={view.groups} selected={picked} onPick={pick} mine={view.myGroupId} />
        <Button className="mt-auto" size="lg" variant="success" icon={<Check className="size-5" />} audioRole="controller" onClick={() => void send('done', { round: view.round })} data-testid="hm-done">
          Done, show scores
        </Button>
      </div>
    );
  }

  if (view.myAnswer !== null) return <PhoneWaiting icon={<Lock className="size-12 text-yellow" />} title="Answer locked in" detail={view.myAnswer} />;

  const submit = async () => {
    const t = text.trim();
    if (!t || pending) return;
    setPending(true);
    audio.sfx('submit');
    audio.vibrate(25);
    await send('answer', { round: view.round, text: t });
    setPending(false);
  };
  return (
    <div className="flex flex-1 flex-col gap-4 p-4">
      <div>
        <div className="mb-1 text-xs text-muted">Prompt {view.round}/{view.totalRounds}</div>
        <TimerBar deadline={view.deadline} total={answerTime} offset={offset} color="#FACC15" />
      </div>
      <p className="text-center text-2xl font-bold leading-snug">{view.prompt}</p>
      <p className="text-center text-sm text-muted">Think like everyone else. Matching answers score!</p>
      <form className="flex flex-1 flex-col justify-center gap-4" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
        <input className="input text-center text-2xl" value={text} onChange={(e) => setText(e.target.value)} placeholder="Your answer" maxLength={HIVE_MAX_ANSWER} autoFocus autoComplete="off" data-testid="hm-input" />
        <Button type="submit" size="lg" icon={<Send className="size-5" />} disabled={!text.trim()} loading={pending} audioRole="controller" silent data-testid="hm-submit">
          Send
        </Button>
      </form>
    </div>
  );
}
