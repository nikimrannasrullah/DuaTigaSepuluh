import { useEffect, useState } from 'react';
import { getGameMeta } from '@dts/shared';
import { api } from '../services/api';
import { ErrorNote, Spinner } from '../components/Feedback';

interface Stats {
  content: { questions: number; words: number };
  live: { rooms: number; players: number };
  sessions: number;
  byGame: { gameId: string; plays: number; avgPlayers: number }[];
  recent: { id: string; gameId: string; roomCode: string; playerCount: number; endedAt: string; winner: string | null }[];
}

export function Dashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    api<Stats>('/api/admin/stats').then(setStats).catch((e) => setError(e.message));
  }, []);
  if (error) return <ErrorNote>{error}</ErrorNote>;
  if (!stats) return <Spinner />;
  const tiles = [
    { label: 'Live rooms', value: stats.live.rooms },
    { label: 'Players online', value: stats.live.players },
    { label: 'Games played', value: stats.sessions },
    { label: 'Questions', value: stats.content.questions },
    { label: 'Drawing words', value: stats.content.words },
  ];
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {tiles.map((t) => (
          <div key={t.label} className="card p-5">
            <div className="label">{t.label}</div>
            <div className="mt-2 font-display text-4xl font-bold">{t.value.toLocaleString()}</div>
          </div>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card p-6">
          <h2 className="mb-4 text-xl font-bold">Plays by game</h2>
          {stats.byGame.length === 0 ? (
            <p className="text-muted">No games played yet.</p>
          ) : (
            <table className="w-full text-left">
              <thead className="text-sm text-muted">
                <tr><th className="pb-2">Game</th><th className="pb-2 text-right">Plays</th><th className="pb-2 text-right">Avg players</th></tr>
              </thead>
              <tbody>
                {stats.byGame.map((g) => (
                  <tr key={g.gameId} className="border-t border-white/5">
                    <td className="py-2">{getGameMeta(g.gameId)?.name ?? g.gameId}</td>
                    <td className="py-2 text-right tabular-nums">{g.plays}</td>
                    <td className="py-2 text-right tabular-nums">{g.avgPlayers}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <div className="card p-6">
          <h2 className="mb-4 text-xl font-bold">Recent games</h2>
          {stats.recent.length === 0 ? (
            <p className="text-muted">Nothing yet.</p>
          ) : (
            <ul className="space-y-2">
              {stats.recent.map((r) => (
                <li key={r.id} className="flex items-center justify-between rounded-xl bg-white/5 px-3 py-2 text-sm">
                  <span className="font-semibold">{getGameMeta(r.gameId)?.name ?? r.gameId}</span>
                  <span className="text-muted">{r.playerCount} players · winner {r.winner ?? '–'} · {new Date(r.endedAt).toLocaleString()}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
