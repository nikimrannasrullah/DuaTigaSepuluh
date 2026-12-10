import { motion } from 'framer-motion';
import { Crown, Home, RotateCcw, Sparkles, Trophy } from 'lucide-react';
import { useEffect } from 'react';
import type { GameMeta, GameResults } from '@dts/shared';
import { Avatar } from '../components/Avatar';
import { Button } from '../components/Button';
import { Leaderboard } from '../components/Leaderboard';
import { getAudio } from '../audio/AudioManager';

const PODIUM = [
  { place: 2, h: 'h-36', color: 'from-[#CBD5E1] to-[#94A3B8]' },
  { place: 1, h: 'h-52', color: 'from-yellow to-warning' },
  { place: 3, h: 'h-28', color: 'from-warning to-[#C2410C]' },
];

export function Results({ results, meta, onPlayAgain, onBack }: { results: GameResults; meta: GameMeta | undefined; onPlayAgain: () => void; onBack: () => void }) {
  const lb = results.leaderboard;
  const winners = lb.filter((e) => results.winners.includes(e.playerId));
  useEffect(() => {
    getAudio('host').sfx('winner');
  }, []);
  const byPodium = (place: number) => lb[place - 1];

  return (
    <div className="mx-auto max-w-6xl">
      <div className="text-center">
        <div className="label">{meta?.name ?? 'Game'} — final results</div>
        <motion.h1 initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="mt-2 flex items-center justify-center gap-3 text-6xl font-bold">
          <Trophy className="size-14 text-yellow" />
          {winners.length === 0 ? 'Good game!' : winners.length === 1 ? `${winners[0].nickname} wins!` : `${winners.map((w) => w.nickname).join(' & ')} tie!`}
        </motion.h1>
      </div>

      {/* Podium */}
      <div className="mx-auto mt-10 flex max-w-3xl items-end justify-center gap-4">
        {PODIUM.map(({ place, h, color }, i) => {
          const e = byPodium(place);
          if (!e) return <div key={place} className="w-1/3" />;
          return (
            <motion.div key={place} className="flex w-1/3 flex-col items-center" initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.3 + (2 - i) * 0.2, type: 'spring' }}>
              {place === 1 && e.score > 0 && <Crown className="mb-2 size-10 text-yellow" />}
              <Avatar name={e.nickname} color={e.color} size={place === 1 ? 72 : 56} />
              <div className="mt-2 max-w-full truncate font-display text-2xl font-bold">{e.nickname}</div>
              <div className="font-display text-xl text-muted tabular-nums">{e.score.toLocaleString()}</div>
              <div className={`mt-3 flex w-full ${h} items-start justify-center rounded-t-3xl bg-gradient-to-b ${color} pt-4 font-display text-5xl font-bold text-bg`}>{e.rank}</div>
            </motion.div>
          );
        })}
      </div>

      <div className="mt-10 grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="card p-6">
          <h2 className="mb-4 text-2xl font-bold">Leaderboard</h2>
          <Leaderboard entries={lb} limit={30} compact={lb.length > 8} />
        </div>
        <div className="space-y-4">
          {results.highlights.length > 0 && (
            <div className="card p-6">
              <h2 className="mb-3 flex items-center gap-2 text-xl font-bold">
                <Sparkles className="size-5 text-pink" /> Highlights
              </h2>
              <ul className="space-y-2 text-muted">
                {results.highlights.map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
            </div>
          )}
          <Button size="lg" className="w-full" icon={<RotateCcw className="size-5" />} onClick={onPlayAgain} data-testid="play-again">
            Play Again
          </Button>
          <Button size="lg" variant="secondary" className="w-full" icon={<Home className="size-5" />} onClick={onBack} data-testid="back-to-selection">
            Game Selection
          </Button>
        </div>
      </div>
    </div>
  );
}
