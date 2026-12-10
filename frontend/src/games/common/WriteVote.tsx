import { motion } from 'framer-motion';
import { Check, Crown, PenLine, Send, ThumbsUp, Vote } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { PlayerPublic, WriteVoteEntry, WriteVoteResult } from '@dts/shared';
import { TimerBar } from '../../components/TimerBar';
import { Button } from '../../components/Button';
import { Avatar } from '../../components/Avatar';
import { getAudio } from '../../audio/AudioManager';
import { AnsweredChips, PhoneWaiting } from './RoundScreens';

interface PhoneBase {
  phase: string;
  round: number;
  deadline: number | null;
  mySubmission: string | null;
  entries: WriteVoteEntry[] | null;
  myVote: string | null;
  result: { votes: number; points: number; winner: boolean } | null;
}

/** Phone: write box during "write", ballot during "vote", personal result during "reveal". */
export function WriteVotePhone({
  view,
  send,
  offset,
  writeTime,
  voteTime,
  maxLength,
  placeholder,
  writeLabel,
}: {
  view: PhoneBase;
  send: (type: string, payload?: unknown) => Promise<{ ok: boolean }>;
  offset: number;
  writeTime: number;
  voteTime: number;
  maxLength: number;
  placeholder: string;
  writeLabel: string;
}) {
  const [text, setText] = useState('');
  const [pending, setPending] = useState(false);
  const audio = getAudio('controller');
  useEffect(() => setText(''), [view.round]);

  if (view.phase === 'write') {
    if (view.mySubmission) return <PhoneWaiting icon={<Check className="size-12 text-success" />} title="Sent!" detail={view.mySubmission} />;
    const submit = async () => {
      if (text.trim().length < 2 || pending) return;
      setPending(true);
      audio.sfx('submit');
      await send('submit', { round: view.round, text: text.trim() });
      setPending(false);
    };
    return (
      <form className="flex flex-1 flex-col gap-3 p-4" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
        <TimerBar deadline={view.deadline} total={writeTime} offset={offset} color="#F472B6" />
        <label className="label flex items-center gap-1.5"><PenLine className="size-4" /> {writeLabel}</label>
        <textarea className="input min-h-32 flex-1 resize-none text-lg" value={text} onChange={(e) => setText(e.target.value)} maxLength={maxLength} placeholder={placeholder} autoFocus data-testid="wv-input" />
        <div className="text-right text-xs text-muted">{text.length}/{maxLength}</div>
        <Button type="submit" size="lg" icon={<Send className="size-5" />} disabled={text.trim().length < 2} loading={pending} audioRole="controller" silent data-testid="wv-submit">
          Send
        </Button>
      </form>
    );
  }
  if (view.phase === 'vote') {
    if (view.myVote) return <PhoneWaiting icon={<ThumbsUp className="size-12 text-pink" />} title="Vote cast!" detail={view.entries?.find((e) => e.id === view.myVote)?.text} />;
    if (!view.entries || view.entries.length === 0) return <PhoneWaiting icon={<Vote className="size-12 text-muted" />} title="Others are voting" />;
    return (
      <div className="flex flex-1 flex-col gap-3 p-4">
        <TimerBar deadline={view.deadline} total={voteTime} offset={offset} color="#FACC15" />
        <p className="label">Tap your favourite</p>
        <div className="space-y-2.5 overflow-y-auto">
          {view.entries.map((e, i) => (
            <button
              key={e.id}
              disabled={pending}
              onClick={async () => {
                setPending(true);
                audio.sfx('submit');
                audio.vibrate(20);
                await send('vote', { round: view.round, id: e.id });
                setPending(false);
              }}
              className="card w-full p-4 text-left text-lg leading-snug transition active:scale-[0.98]"
              data-testid={`wv-vote-${i}`}
            >
              {e.text}
            </button>
          ))}
        </div>
      </div>
    );
  }
  const r = view.result;
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-6 text-center" data-testid="wv-result">
      {r?.winner ? <Crown className="size-16 text-yellow" /> : <ThumbsUp className="size-14 text-pink" />}
      <h2 className="mt-3 text-3xl font-bold">{r?.winner ? 'Your line won!' : view.mySubmission ? `${r?.votes ?? 0} vote${r?.votes === 1 ? '' : 's'}` : 'Round over'}</h2>
      {!!r?.points && <div className="mt-2 font-display text-3xl font-bold text-success">+{r.points}</div>}
    </div>
  );
}

/** Host: progress while writing/voting, anonymous entries while voting, authors and votes on reveal. */
export function WriteVoteHostBody({
  view,
  players,
  offset,
  accent,
}: {
  view: { phase: string; deadline: number | null; writeTime: number; voteTime: number; submittedIds: string[]; votedIds: string[]; entries: WriteVoteEntry[] | null; results: WriteVoteResult[] | null };
  players: PlayerPublic[];
  offset: number;
  accent: string;
}) {
  if (view.phase === 'write') {
    return (
      <div className="space-y-6">
        <TimerBar deadline={view.deadline} total={view.writeTime} offset={offset} color={accent} ticks large />
        <p className="text-center text-2xl text-muted">Write on your phone! {view.submittedIds.length} sent</p>
        <AnsweredChips players={players} doneIds={view.submittedIds} />
      </div>
    );
  }
  if (view.phase === 'vote' && view.entries) {
    return (
      <div className="space-y-5" data-testid="wv-host-vote">
        <TimerBar deadline={view.deadline} total={view.voteTime} offset={offset} color="#FACC15" ticks large />
        <div className="grid gap-3 md:grid-cols-2">
          {view.entries.map((e, i) => (
            <motion.div key={e.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }} className="card p-5 text-xl leading-snug">
              {e.text}
            </motion.div>
          ))}
        </div>
        <p className="text-center text-muted">Vote on your phone · {view.votedIds.length} voted</p>
      </div>
    );
  }
  if (view.results) {
    return (
      <div className="grid gap-3 md:grid-cols-2" data-testid="wv-host-reveal">
        {view.results.map((r, i) => (
          <motion.div key={r.id} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.1 }} className={`card p-5 ${r.winner ? 'ring-4 ring-yellow' : ''}`}>
            <p className="text-xl leading-snug">{r.text}</p>
            <div className="mt-3 flex items-center gap-2">
              <Avatar name={r.authorName} color={r.authorColor} size={26} />
              <span className="flex-1 font-semibold">{r.authorName}</span>
              {r.winner && <Crown className="size-5 text-yellow" />}
              <span className="text-muted">{r.votes} vote{r.votes === 1 ? '' : 's'}</span>
              {r.points > 0 && <span className="font-bold text-success">+{r.points}</span>}
            </div>
          </motion.div>
        ))}
        {view.results.length === 0 && <p className="text-center text-muted md:col-span-2">Nobody wrote anything this round.</p>}
      </div>
    );
  }
  return null;
}
