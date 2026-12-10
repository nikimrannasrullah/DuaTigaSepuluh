import { useEffect, useState } from 'react';
import type { GameSettings, SettingField } from '@dts/shared';
import { api } from '../services/api';
import { ErrorNote, Spinner } from '../components/Feedback';
import { Button } from '../components/Button';
import { GameSettingsPanel } from '../host/GameSettingsPanel';

interface AdminGame {
  id: string;
  name: string;
  collection: string;
  active: boolean;
  implemented: boolean;
  defaultSettings: GameSettings;
  settingsSchema: SettingField[];
}

export function GamesAdmin() {
  const [games, setGames] = useState<AdminGame[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const load = () => api<{ games: AdminGame[] }>('/api/admin/games').then((r) => setGames(r.games)).catch((e) => setError(e.message));
  useEffect(() => void load(), []);
  if (error) return <ErrorNote>{error}</ErrorNote>;
  if (!games) return <Spinner />;

  const patch = async (id: string, body: object) => {
    try {
      await api(`/api/admin/games/${id}`, { method: 'PATCH', json: body });
      setSaved(id);
      setTimeout(() => setSaved(null), 1500);
      await load();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <div className="space-y-4">
      {games.map((g) => (
        <div key={g.id} className="card p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-xl font-bold">{g.name}</h3>
              <div className="text-sm capitalize text-muted">
                {g.collection} · {g.implemented ? (g.active ? 'Active' : 'Hidden from players') : 'Not implemented yet (hidden)'}
              </div>
            </div>
            {g.implemented && (
              <Button variant={g.active ? 'secondary' : 'success'} size="sm" onClick={() => patch(g.id, { active: !g.active })}>
                {g.active ? 'Deactivate' : 'Activate'}
              </Button>
            )}
          </div>
          {g.implemented && g.settingsSchema.length > 0 && <DefaultsEditor game={g} saved={saved === g.id} onSave={(next) => patch(g.id, { defaultSettings: next })} />}
        </div>
      ))}
    </div>
  );
}

function DefaultsEditor({ game, saved, onSave }: { game: AdminGame; saved: boolean; onSave: (s: GameSettings) => void }) {
  const [draft, setDraft] = useState<GameSettings>(game.defaultSettings);
  useEffect(() => setDraft(game.defaultSettings), [game.defaultSettings]);
  const dirty = JSON.stringify(draft) !== JSON.stringify(game.defaultSettings);
  return (
    <div className="mt-5 border-t border-white/5 pt-5">
      <div className="label mb-3">Default settings {saved && <span className="ml-2 normal-case text-success">Saved</span>}</div>
      <GameSettingsPanel fields={game.settingsSchema} values={draft} onChange={setDraft} />
      <div className="mt-4 flex justify-end">
        <Button size="sm" disabled={!dirty} onClick={() => onSave(draft)}>Save defaults</Button>
      </div>
    </div>
  );
}
