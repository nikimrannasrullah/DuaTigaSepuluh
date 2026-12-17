import { motion } from 'framer-motion';
import { Check, Drama, Search, Send } from 'lucide-react';
import { useEffect, useState } from 'react';
import { BLUFF_MAX_LENGTH, type BluffItPlayerView } from '@dts/shared';
import { PhoneStanding } from '../../common/RevealBoard';
import type { ControllerProps } from '../../types';
import { TimerBar } from '../../../components/TimerBar';
import { Button } from '../../../components/Button';
import { getAudio } from '../../../audio/AudioManager';
import { PhoneWaiting } from '../../common/RoundScreens';
import { Fact } from './Fact';

export function BluffItController({ view, send, offset, room, onEvent }: ControllerProps<BluffItPlayerView>) {
  const settings = room.selectedGame?.settings;
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const audio = getAudio('controller');
  useEffect(() => {
    setText('');
    setError(null);
  }, [view.round]);
  useEffect(
    () =>
      onEvent((msg) => {
        if (msg.type !== 'bluff:rejected') return;
        audio.sfx('wrong');
        setError((msg.payload as { reason?: string })?.reason ?? 'Try another answer.');
      }),
    [onEvent, audio],
  );

  if (view.phase === 'reveal') {
    const r = view.result;
    return (
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="flex flex-1 flex-col items-center justify-center px-6 text-center" data-testid="bi-result">
        <div className="label">The truth</div>
        <div className="font-display text-4xl font-bold text-success">{r?.truth}</div>
        <p className="mt-5 text-xl">{r?.foundTruth ? 'You found it! 🎯' : view.myPick ? 'You got bluffed!' : 'No pick this time.'}</p>
        {!!r?.fooled && <p className="mt-1 text-xl">Your bluff fooled <span className="font-bold text-pink">{r.fooled}</span> {r.fooled === 1 ? 'player' : 'players'} 🎭</p>}
        <div className="mt-4 font-display text-4xl font-bold text-success">+{r?.points ?? 0}</div>
        <PhoneStanding score={view.score} rank={view.rank} />
      </motion.div>
    );
  }

  if (view.phase === 'write') {
    if (view.myFake) return <PhoneWaiting icon={<Check className="size-12 text-success" />} title="Bluff ready" detail={view.myFake} />;
    const submit = async () => {
      if (!text.trim() || pending) return;
      setPending(true);
      setError(null);
      audio.sfx('submit');
      await send('fake', { round: view.round, text: text.trim() });
      setPending(false);
    };
    return (
      <form className="flex flex-1 flex-col gap-3 p-4" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
        <TimerBar deadline={view.deadline} total={Number(settings?.writeTime ?? 45)} offset={offset} color="#F472B6" />
        <Fact text={view.fact} className="text-center text-xl font-semibold leading-snug" />
        <label className="label mt-2 flex items-center gap-1.5"><Drama className="size-4" /> Your fake answer</label>
        <input className="input text-center text-2xl" value={text} onChange={(e) => { setText(e.target.value); setError(null); }} maxLength={BLUFF_MAX_LENGTH} placeholder="Something believable…" autoFocus autoComplete="off" data-testid="bi-input" />
        {error && <p className="text-center text-error" data-testid="bi-error">{error}</p>}
        <div className="flex-1" />
        <Button type="submit" size="lg" icon={<Send className="size-5" />} disabled={!text.trim()} loading={pending} audioRole="controller" silent data-testid="bi-submit">
          Send bluff
        </Button>
      </form>
    );
  }

  if (view.myPick) return <PhoneWaiting icon={<Search className="size-12 text-pink" />} title="Pick locked in" detail={view.options?.find((o) => o.id === view.myPick)?.text} />;
  const pick = async (id: string) => {
    if (pending) return;
    setPending(true);
    audio.sfx('submit');
    audio.vibrate(20);
    await send('pick', { round: view.round, id });
    setPending(false);
  };
  return (
    <div className="flex flex-1 flex-col gap-3 p-4">
      <TimerBar deadline={view.deadline} total={Number(settings?.voteTime ?? 20)} offset={offset} color="#F472B6" />
      <Fact text={view.fact} className="text-center text-lg font-semibold leading-snug" />
      <p className="text-center text-sm text-muted">Which answer is the real one?</p>
      <div className="flex flex-1 flex-col gap-2 overflow-y-auto">
        {view.options?.map((o, i) => (
          <button key={o.id} disabled={pending} onClick={() => pick(o.id)} className="card min-h-14 p-3 text-center font-display text-xl font-semibold active:scale-95" data-testid={`bi-option-${i}`}>
            {o.text}
          </button>
        ))}
      </div>
    </div>
  );
}
