import { motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Clock, MonitorPlay, QrCode, Smartphone, Sparkles, Users } from 'lucide-react';
import { BRAND, COLLECTIONS, COLLECTION_ORDER } from '@dts/shared';
import { Button } from '../components/Button';
import { LogoMark, Wordmark } from '../components/Logo';
import { THEMES, playersLabel } from '../collections/themes';
import { useCatalog } from '../hooks/useCatalog';
import { useMusic } from '../audio/useAudio';

export function Home() {
  const navigate = useNavigate();
  const { games } = useCatalog();
  useMusic('platform', 'lobby', 'home');

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6">
      {/* Hero */}
      <section className="grid items-center gap-10 py-12 lg:grid-cols-[1.2fr_1fr] lg:py-20">
        <div>
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="chip mb-6 bg-white/5 text-violet">
            <Sparkles className="size-4" /> Party games for 2–30 players. No app needed.
          </motion.div>
          <motion.h1 initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="text-5xl font-bold leading-[1.05] sm:text-6xl lg:text-7xl">
            <Wordmark className="block text-5xl sm:text-6xl lg:text-7xl" />
            <span className="mt-3 block text-ink">{BRAND.tagline}</span>
          </motion.h1>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 }} className="mt-6 max-w-xl text-lg text-muted">
            Put DuaTigaSepuluh on a laptop or TV, scan the code with your phones, and play quizzes, drawing games and reflex challenges together. {BRAND.supporting}
          </motion.p>
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="mt-8 flex flex-wrap gap-3">
            <Button size="lg" icon={<MonitorPlay className="size-5" />} onClick={() => navigate('/host')}>
              Create Room
            </Button>
            <Button size="lg" variant="secondary" icon={<Smartphone className="size-5" />} onClick={() => navigate('/play')}>
              Join Room
            </Button>
          </motion.div>
        </div>
        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.1, type: 'spring' }} className="relative mx-auto hidden aspect-square w-full max-w-md lg:block">
          <div className="absolute inset-8 rounded-full bg-gradient-to-br from-purple/30 via-pink/20 to-cyan/30 blur-3xl" />
          <LogoMark size={420} className="relative animate-float drop-shadow-2xl" />
        </motion.div>
      </section>

      {/* Collections */}
      <section aria-labelledby="collections" className="py-6">
        <h2 id="collections" className="mb-6 text-3xl font-bold">Pick a collection</h2>
        <div className="grid gap-5 md:grid-cols-3">
          {COLLECTION_ORDER.map((id, i) => {
            const c = COLLECTIONS[id];
            const t = THEMES[id];
            const count = games.filter((g) => g.collection === id && g.id !== 'mixed').length;
            return (
              <motion.div key={id} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.08 }}>
                <Link to={`/collections/${id}`} className={`group card relative block overflow-hidden p-7 transition hover:-translate-y-1 ${t.hoverGlow}`}>
                  <div className={`absolute -right-10 -top-10 size-40 rounded-full bg-gradient-to-br ${t.gradient} opacity-25 blur-2xl transition group-hover:opacity-40`} />
                  <div className={`mb-6 inline-flex size-14 items-center justify-center rounded-2xl bg-gradient-to-br ${t.gradient}`}>
                    <t.icon className="size-7 text-bg" />
                  </div>
                  <h3 className="text-3xl font-bold">{c.name}</h3>
                  <p className="mt-2 text-muted">{c.description}</p>
                  <div className={`mt-6 flex items-center gap-2 font-semibold ${t.text}`}>
                    {count} game{count === 1 ? '' : 's'} ready <ArrowRight className="size-4 transition group-hover:translate-x-1" />
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Featured */}
      <section aria-labelledby="featured" className="py-10">
        <h2 id="featured" className="mb-6 text-3xl font-bold">Featured games</h2>
        <div className="grid gap-5 md:grid-cols-3">
          {games.map((g) => {
            const t = THEMES[g.collection];
            return (
              <div key={g.id} className="card flex flex-col p-6">
                <div className={`chip mb-4 w-fit ${t.soft} ${t.text}`}>
                  <t.icon className="size-4" /> {COLLECTIONS[g.collection].name}
                </div>
                <h3 className="text-2xl font-bold">{g.name}</h3>
                <p className="mt-1 text-sm font-semibold text-violet">{g.tagline}</p>
                <p className="mt-3 flex-1 text-muted">{g.description}</p>
                <div className="mt-5 flex gap-4 text-sm text-muted">
                  <span className="inline-flex items-center gap-1.5"><Users className="size-4" /> {playersLabel(g.minPlayers, g.maxPlayers, g.id)}</span>
                  <span className="inline-flex items-center gap-1.5"><Clock className="size-4" /> {g.duration}</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* How it works */}
      <section aria-labelledby="how" className="py-10">
        <h2 id="how" className="mb-6 text-3xl font-bold">How it works</h2>
        <div className="grid gap-5 md:grid-cols-3">
          {[
            { icon: MonitorPlay, title: '1. Create a room', text: 'Open DuaTigaSepuluh on a computer or TV and press Create Room.', color: 'text-purple' },
            { icon: QrCode, title: '2. Scan to join', text: 'Players scan the QR code or type the 4-letter code on their phones.', color: 'text-pink' },
            { icon: Smartphone, title: '3. Play together', text: 'Pick a game. Phones become controllers, the big screen shows the action.', color: 'text-cyan' },
          ].map((s) => (
            <div key={s.title} className="card p-6">
              <s.icon className={`mb-4 size-8 ${s.color}`} />
              <h3 className="text-xl font-bold">{s.title}</h3>
              <p className="mt-2 text-muted">{s.text}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
