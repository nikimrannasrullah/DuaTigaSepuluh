import { motion } from 'framer-motion';
import { FastForward, Gamepad2 } from 'lucide-react';
import type { GameMeta } from '@dts/shared';
import { COLLECTIONS } from '@dts/shared';
import { THEMES } from '../collections/themes';
import { Button } from '../components/Button';
import { useRemaining } from '../hooks/useServerClock';

/** Short instruction screen shown before every game (spec §24). */
export function GameIntro({ meta, endsAt, offset, onSkip }: { meta: GameMeta; endsAt: number | null; offset: number; onSkip: () => void }) {
  const t = THEMES[meta.collection];
  const remaining = useRemaining(endsAt, offset);
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-4xl flex-col items-center justify-center text-center">
      <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 18 }} className={`mb-6 inline-flex size-24 items-center justify-center rounded-3xl bg-gradient-to-br ${t.gradient} ${t.glow}`}>
        <t.icon className="size-12 text-bg" />
      </motion.div>
      <div className={`label ${t.text}`}>{COLLECTIONS[meta.collection].name}</div>
      <h1 className="mt-2 text-6xl font-bold sm:text-7xl">{meta.name}</h1>
      <p className="mt-3 text-2xl text-muted">{meta.tagline}</p>
      <ol className="mt-10 grid w-full gap-4 text-left sm:grid-cols-3">
        {meta.instructions.map((line, i) => (
          <motion.li key={line} initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.2 + i * 0.15 }} className="card p-5">
            <div className={`font-display text-4xl font-bold ${t.text}`}>{i + 1}</div>
            <p className="mt-2 text-lg">{line}</p>
          </motion.li>
        ))}
      </ol>
      <p className="mt-6 inline-flex items-center gap-2 text-muted">
        <Gamepad2 className="size-5" /> {meta.controls}
      </p>
      <div className="mt-10 flex items-center gap-4">
        <span className="text-muted">Starting in {Math.ceil(remaining / 1000)}s</span>
        <Button variant="secondary" icon={<FastForward className="size-5" />} onClick={onSkip} data-testid="skip-intro">
          Start now
        </Button>
      </div>
    </div>
  );
}
