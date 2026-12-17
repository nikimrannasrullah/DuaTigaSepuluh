import { motion } from 'framer-motion';
import { Lock, RotateCcw, Send, Star } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { RankItPlayerView } from '@dts/shared';
import { PhoneStanding } from '../../common/RevealBoard';
import type { ControllerProps } from '../../types';
import { TimerBar } from '../../../components/TimerBar';
import { Button } from '../../../components/Button';
import { getAudio } from '../../../audio/AudioManager';
import { PhoneWaiting } from '../../common/RoundScreens';

export function RankItController({ view, send, offset, room }: ControllerProps<RankItPlayerView>) {
  const total = Number(room.selectedGame?.settings.questionTime ?? 30);
  const [order, setOrder] = useState<number[]>([]);
  const [pending, setPending] = useState(false);
  const audio = getAudio('controller');
  useEffect(() => setOrder([]), [view.round]);

  if (view.phase === 'reveal') {
    const r = view.result;
    return (
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="flex flex-1 flex-col items-center px-6 py-4 text-center" data-testid="ri-result">
        {r?.perfect ? <Star className="size-16 fill-yellow text-yellow" /> : null}
        <h2 className="mt-2 text-3xl font-bold">{r?.perfect ? 'Perfect order!' : view.myOrder ? `${r?.correctPlaces ?? 0} of 4 in place` : "Time's up"}</h2>
        <div className="mt-1 font-display text-3xl font-bold text-success">+{r?.points ?? 0}</div>
        <ol className="mt-5 w-full space-y-2 text-left">
          {r?.order.map((idx, place) => (
            <li key={idx} className={`card flex items-center gap-3 p-3 ${view.myOrder?.[place] === idx ? 'ring-2 ring-success' : ''}`}>
              <span className="w-6 font-display text-xl font-bold text-violet">{place + 1}</span>
              <span className="flex-1 font-semibold">{view.items[idx]}</span>
              <span className="text-sm text-muted">{r.values[idx]}</span>
            </li>
          ))}
        </ol>
        <PhoneStanding score={view.score} rank={view.rank} />
      </motion.div>
    );
  }
  if (view.myOrder) return <PhoneWaiting icon={<Lock className="size-12 text-violet" />} title="Order locked in" detail={view.myOrder.map((i) => view.items[i]).join(' → ')} />;

  const toggle = (i: number) => {
    audio.vibrate(10);
    setOrder((o) => (o.includes(i) ? o.slice(0, o.indexOf(i)) : [...o, i]));
  };
  const submit = async () => {
    if (order.length !== view.items.length || pending) return;
    setPending(true);
    audio.sfx('submit');
    await send('order', { round: view.round, order });
    setPending(false);
  };
  return (
    <div className="flex flex-1 flex-col gap-3 p-4">
      <TimerBar deadline={view.deadline} total={total} offset={offset} color="#8B5CF6" />
      <p className="text-center text-xl font-semibold leading-snug">{view.prompt}</p>
      <p className="text-center text-sm text-muted">Tap in order, starting with <span className="font-semibold text-ink">{view.ends[0].toLowerCase()}</span>. Tap again to undo.</p>
      <div className="flex flex-1 flex-col gap-3">
        {view.items.map((it, i) => {
          const pos = order.indexOf(i);
          return (
            <button key={it} onClick={() => toggle(i)} className={`flex flex-1 items-center gap-3 rounded-3xl px-5 text-left font-display text-xl font-semibold transition active:scale-95 ${pos >= 0 ? 'bg-violet/80 text-white' : 'bg-elevated'}`} data-testid={`ri-item-${i}`}>
              <span className={`flex size-10 shrink-0 items-center justify-center rounded-full font-bold ${pos >= 0 ? 'bg-white text-violet' : 'border-2 border-white/20 text-muted'}`}>{pos >= 0 ? pos + 1 : ''}</span>
              <span className="leading-tight">{it}</span>
            </button>
          );
        })}
      </div>
      <div className="flex gap-3">
        <Button variant="secondary" size="lg" icon={<RotateCcw className="size-5" />} onClick={() => setOrder([])} disabled={order.length === 0} audioRole="controller">Reset</Button>
        <Button className="flex-1" size="lg" icon={<Send className="size-5" />} onClick={() => void submit()} disabled={order.length !== view.items.length} loading={pending} audioRole="controller" silent data-testid="ri-submit">
          Lock in
        </Button>
      </div>
    </div>
  );
}
