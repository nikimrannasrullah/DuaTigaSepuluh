import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Clock, Play, Users } from 'lucide-react';
import { COLLECTIONS, type CollectionId } from '@dts/shared';
import { THEMES, playersLabel } from '../collections/themes';
import { useCatalog } from '../hooks/useCatalog';
import { Button } from '../components/Button';
import { useMusic } from '../audio/useAudio';

export function CollectionPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { games } = useCatalog();
  const valid = id && id in COLLECTIONS;
  useMusic(valid ? THEMES[id as CollectionId].music : 'platform', 'lobby', 'browse');
  if (!valid) return <Navigate to="/" replace />;
  const c = COLLECTIONS[id as CollectionId];
  const t = THEMES[id as CollectionId];
  const list = games.filter((g) => g.collection === id && g.id !== 'mixed');

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <Link to="/" className="mb-6 inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink">
        <ArrowLeft className="size-4" /> All collections
      </Link>
      <div className="card relative mb-10 overflow-hidden p-8 sm:p-10">
        <div className={`absolute inset-0 bg-gradient-to-br ${t.gradient} opacity-15`} />
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center">
          <div className={`inline-flex size-20 shrink-0 items-center justify-center rounded-3xl bg-gradient-to-br ${t.gradient}`}>
            <t.icon className="size-10 text-bg" />
          </div>
          <div>
            <h1 className="text-5xl font-bold">{c.name}</h1>
            <p className="mt-2 text-xl text-muted">{c.description}</p>
            <p className="mt-1 text-muted">{c.blurb}</p>
          </div>
        </div>
      </div>

      {list.length === 0 ? (
        <p className="text-muted">No games are available in this collection right now.</p>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {list.map((g) => (
            <div key={g.id} className={`card flex flex-col p-7 ring-0 transition hover:ring-2 ${t.ring}`}>
              <h2 className="text-3xl font-bold">{g.name}</h2>
              <p className={`mt-1 font-semibold ${t.text}`}>{g.tagline}</p>
              <p className="mt-4 flex-1 text-muted">{g.description}</p>
              <ul className="mt-4 space-y-1.5 text-sm text-muted">
                {g.instructions.map((line) => (
                  <li key={line} className="flex gap-2">
                    <span className={t.text}>•</span> {line}
                  </li>
                ))}
              </ul>
              <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                <div className="flex gap-4 text-sm text-muted">
                  <span className="inline-flex items-center gap-1.5"><Users className="size-4" /> {playersLabel(g.minPlayers, g.maxPlayers, g.id)}</span>
                  <span className="inline-flex items-center gap-1.5"><Clock className="size-4" /> {g.duration}</span>
                </div>
                <Button size="sm" icon={<Play className="size-4" />} onClick={() => navigate(`/host?game=${g.id}`)}>
                  Host this game
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
