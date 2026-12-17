import { motion } from 'framer-motion';
import { Lock, Send, Vote } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { normalizeAnswer, ODD_CLUE_MAX, type OddOneOutPlayerView } from '@dts/shared';
import type { ControllerProps } from '../../types';
import { TimerBar } from '../../../components/TimerBar';
import { Button } from '../../../components/Button';
import { getAudio } from '../../../audio/AudioManager';
import { PhoneRankLine, PhoneWaiting } from '../../common/RoundScreens';
import { VotePlayers } from '../../common/VotePlayers';

function clueProblem(clue: string, word: string | null): string | null {
  const t = clue.trim();
  if (!t) return null;
  if (/\s/.test(t)) return 'One word only.';
  const c = normalizeAnswer(t).replace(/ /g, '');
  const w = normalizeAnswer(word ?? '').replace(/ /g, '');
  if (c.length < 2) return 'Too short.';
  if (w && (c.includes(w) || w.includes(c))) return 'That gives your word away!';
  return null;
}

export function OddOneOutController({ view, send, offset, room, me }: ControllerProps<OddOneOutPlayerView>) {
  const clueTime = Number(room.selectedGame?.settings.clueTime ?? 40);
  const voteTime = Number(room.selectedGame?.settings.voteTime ?? 60);
  const [text, setText] = useState('');
  const audio = getAudio('controller');
  useEffect(() => setText(''), [view.round]);
  const lastKey = useRef('');
  useEffect(() => {
    const key = `${view.round}-${view.phase}`;
    if (key === lastKey.current) return;
    lastKey.current = key;
    if (view.phase === 'reveal') audio.sfx(view.myPoints > 0 ? 'correct' : 'wrong');
    if (view.phase === 'clue') audio.vibrate([40, 30, 40]);
  }, [view.round, view.phase, view.myPoints, audio]);

  if (view.phase === 'reveal' && view.reveal) {
    const r = view.reveal;
    const wasOdd = r.oddId === me.id;
    return (
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="flex flex-1 flex-col items-center justify-center px-6 text-center" data-testid="ooo-result">
        <div className="label">{wasOdd ? 'You were the odd one out!' : `The odd one was ${r.oddName}`}</div>
        <p className="mt-3 text-lg">Everyone had <b className="text-cyan">{r.majorityWord}</b></p>
        <p className="text-lg">{wasOdd ? 'You' : r.oddName} had <b className="text-pink">{r.oddWord}</b></p>
        <div className="mt-3 text-2xl font-bold">{r.oddLeft ? 'They left the room' : r.caught ? (wasOdd ? 'You got caught!' : 'Caught!') : wasOdd ? 'You got away with it!' : 'They got away!'}</div>
        <div className={`mt-2 font-display text-4xl font-bold ${view.myPoints ? 'text-success' : 'text-muted'}`}>+{view.myPoints}</div>
        <PhoneRankLine rank={view.rank} score={view.score} />
      </motion.div>
    );
  }

  if (!view.word) {
    return <PhoneWaiting icon={<Lock className="size-12 text-pink" />} title="You joined mid-round" detail="You’ll get a word next round." />;
  }

  if (view.phase === 'vote') {
    return (
      <div className="flex flex-1 flex-col gap-3 p-4">
        <TimerBar deadline={view.deadline} total={voteTime} offset={offset} color="#F472B6" />
        <p className="text-center text-sm text-muted">Your word: <b className="text-ink">{view.word}</b></p>
        <h2 className="flex items-center justify-center gap-2 text-2xl font-bold"><Vote className="size-6 text-pink" /> {view.myVote ? 'Vote locked in' : 'Who has a different word?'}</h2>
        <VotePlayers
          options={view.clues.map((c) => ({ playerId: c.playerId, nickname: c.nickname, color: c.color, detail: c.clue }))}
          myId={me.id}
          myVote={view.myVote}
          onVote={(id) => {
            audio.sfx('submit');
            void send('vote', { round: view.round, playerId: id });
          }}
        />
      </div>
    );
  }

  if (view.myClue) return <PhoneWaiting icon={<Lock className="size-12 text-pink" />} title="Clue locked in" detail={view.myClue} />;
  const problem = clueProblem(text, view.word);
  return (
    <div className="flex flex-1 flex-col gap-4 p-4">
      <TimerBar deadline={view.deadline} total={clueTime} offset={offset} color="#F472B6" />
      <div className="text-center">
        <div className="label">Your secret word</div>
        <div className="font-display text-5xl font-bold text-pink" data-testid="ooo-word">{view.word}</div>
        <p className="mt-2 text-sm text-muted">Someone has a different word. It might be you!</p>
      </div>
      <form
        className="flex flex-1 flex-col justify-center gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (!text.trim() || problem) return;
          audio.sfx('submit');
          void send('clue', { round: view.round, text: text.trim() });
        }}
      >
        <input className="input text-center text-2xl" value={text} onChange={(e) => setText(e.target.value)} placeholder="One-word clue" maxLength={ODD_CLUE_MAX} autoComplete="off" autoCorrect="off" data-testid="ooo-input" />
        {problem && <p className="text-center text-sm text-warning">{problem}</p>}
        <Button type="submit" size="lg" icon={<Send className="size-5" />} disabled={!text.trim() || !!problem} audioRole="controller" silent data-testid="ooo-submit">
          Send clue
        </Button>
      </form>
    </div>
  );
}
