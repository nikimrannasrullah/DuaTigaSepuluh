import { motion } from 'framer-motion';
import { useCallback } from 'react';
import { Shuffle } from 'lucide-react';
import type { MixedPlayerView } from '@dts/shared';
import type { ControllerProps } from '../types';
import { GAME_UI } from '../registry';
import { THEMES } from '../../collections/themes';
import { Spinner } from '../../components/Feedback';
import { PhoneRankLine } from '../common/RoundScreens';
import { mapRoundBack, useInnerRoom, withMixRound } from './common';

export function MixedController({ view, room, me, offset, send, sendFast, onEvent }: ControllerProps<MixedPlayerView>) {
  const next = view.next;
  const UI = GAME_UI[next.id];
  const innerRoom = useInnerRoom(room, next.id);
  const { view: inner, original } = view.inner ? withMixRound(view.inner, view.round, view.totalRounds) : { view: null, original: null };
  const innerSend = useCallback((type: string, payload?: unknown) => send(type, mapRoundBack(payload, view.round, original)), [send, view.round, original]);
  const innerSendFast = useCallback((type: string, payload?: unknown) => sendFast(type, mapRoundBack(payload, view.round, original)), [sendFast, view.round, original]);

  if (view.phase === 'intro') {
    const t = THEMES[next.collection];
    return (
      <motion.div key={view.round} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="flex flex-1 flex-col justify-center px-6 text-center" data-testid="mixed-phone-next">
        <div className="chip mx-auto bg-white/10 font-display">
          <Shuffle className="size-4 text-yellow" /> Round {view.round} of {view.totalRounds}
        </div>
        <div className="mt-6 label">Next up</div>
        <div className="mt-2 flex items-center justify-center gap-3">
          <span className={`inline-flex size-12 items-center justify-center rounded-2xl bg-gradient-to-br ${t.gradient}`}>
            <t.icon className="size-7 text-bg" />
          </span>
          <h1 className="font-display text-4xl font-bold">{next.name}</h1>
        </div>
        <p className={`mt-3 font-semibold ${t.text}`}>{next.tagline}</p>
        <p className="mt-6 text-sm text-muted"><span className="font-semibold text-ink">Controls: </span>{next.controls}</p>
        <PhoneRankLine rank={view.rank} score={view.score} />
      </motion.div>
    );
  }
  if (!UI || !inner) return <Spinner label={`Loading ${next.name}…`} />;
  return <UI.Controller key={view.round} view={inner} room={innerRoom} me={me} offset={offset} send={innerSend} sendFast={innerSendFast} onEvent={onEvent} />;
}
