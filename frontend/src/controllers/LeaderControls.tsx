import { useEffect, useMemo, useState } from 'react';
import { Check, Crown, LayoutGrid, Play, RotateCcw, SkipForward, UserX, WifiOff } from 'lucide-react';
import { COLLECTIONS, COLLECTION_ORDER, type CollectionId, type GameId, type GameSettings, type RoomSnapshot } from '@dts/shared';
import { Avatar } from '../components/Avatar';
import { Button } from '../components/Button';
import { ErrorNote } from '../components/Feedback';
import { Modal } from '../components/Modal';
import { THEMES } from '../collections/themes';
import { useCatalog } from '../hooks/useCatalog';
import { GameSettingsPanel } from '../host/GameSettingsPanel';
import { MixedModeCard } from '../host/MixedModeCard';
import type { AckResult } from '../sockets/socket';

export interface LeaderActions {
  selectGame: (gameId: GameId | null, settings?: GameSettings) => Promise<AckResult>;
  startGame: () => Promise<AckResult>;
  skipIntro: () => Promise<AckResult>;
  kick: (id: string) => Promise<AckResult>;
  restartGame: () => Promise<AckResult>;
  backToSelection: () => Promise<AckResult>;
  gameAction: (type: string) => Promise<AckResult>;
}

export function LeaderBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-yellow/15 px-2.5 py-1 text-xs font-semibold text-yellow" data-testid="leader-badge">
      <Crown className="size-3.5" /> Room leader
    </span>
  );
}

/** Phone lobby for the room leader: choose a game, adjust settings, manage players and start. */
export function LeaderLobby({ room, myId, actions }: { room: RoomSnapshot; myId: string; actions: LeaderActions }) {
  const { games } = useCatalog();
  const selected = room.selectedGame;
  const selectedMeta = games.find((g) => g.id === selected?.gameId) ?? null;
  const [tab, setTab] = useState<CollectionId>(selectedMeta?.collection ?? 'knowledge');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [settings, setSettings] = useState<GameSettings>(selected?.settings ?? {});
  const serverSettings = JSON.stringify(selected?.settings ?? {});
  useEffect(() => setSettings(selected?.settings ?? {}), [serverSettings, selected?.gameId]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (selectedMeta) setTab(selectedMeta.collection);
  }, [selectedMeta?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const mixedMeta = games.find((g) => g.id === 'mixed');
  const tabGames = useMemo(() => games.filter((g) => g.collection === tab && g.id !== 'mixed'), [games, tab]);
  const connected = room.players.filter((p) => p.connected).length;
  const needed = selectedMeta ? Math.max(0, selectedMeta.minPlayers - connected) : 0;

  const run = async (fn: () => Promise<AckResult>) => {
    setError(null);
    const res = await fn();
    if (!res.ok) setError(res.error);
  };

  return (
    <div className="flex flex-1 flex-col gap-4 p-4" data-testid="leader-lobby">
      <div className="text-center">
        <LeaderBadge />
        <h1 className="mt-2 text-2xl font-bold">You're running this room</h1>
        <p className="text-sm text-muted">Pick a game and start when everyone is in.</p>
      </div>

      <section className="card p-4">
        {mixedMeta && <MixedModeCard compact active={selected?.gameId === 'mixed'} onPick={() => run(() => actions.selectGame('mixed', selected?.gameId === 'mixed' ? settings : mixedMeta.defaults))} />}
        <div className="mb-3 flex gap-1.5 overflow-x-auto" role="tablist">
          {COLLECTION_ORDER.map((id) => {
            const t = THEMES[id];
            return (
              <button
                key={id}
                role="tab"
                aria-selected={tab === id}
                onClick={() => setTab(id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 font-display text-sm font-semibold transition ${tab === id ? `bg-gradient-to-br ${t.gradient} text-bg` : 'bg-white/5 text-muted'}`}
              >
                <t.icon className="size-4" /> {COLLECTIONS[id].name}
              </button>
            );
          })}
        </div>
        <div className="space-y-2">
          {tabGames.map((g) => {
            const active = selected?.gameId === g.id;
            const t = THEMES[g.collection];
            return (
              <button
                key={g.id}
                onClick={() => run(() => actions.selectGame(g.id, active ? settings : g.defaults))}
                className={`relative w-full rounded-2xl border p-3 text-left transition ${active ? `border-transparent ring-2 ${t.ring} ${t.soft}` : 'border-white/10 bg-white/[0.03]'}`}
                data-testid={`leader-pick-${g.id}`}
              >
                {active && <Check className={`absolute right-3 top-3 size-5 ${t.text}`} />}
                <div className="font-display text-lg font-bold">{g.name}</div>
                <div className="text-sm text-muted">{g.tagline}</div>
              </button>
            );
          })}
          {tabGames.length === 0 && <p className="text-sm text-muted">More games for this collection are coming soon.</p>}
        </div>
      </section>

      {selectedMeta && (
        <section className="card p-4">
          <div className="label mb-3">{selectedMeta.name} settings</div>
          <GameSettingsPanel
            fields={selectedMeta.settings}
            values={settings}
            onChange={(next) => {
              setSettings(next);
              void run(() => actions.selectGame(selectedMeta.id, next));
            }}
          />
        </section>
      )}

      <section className="card p-4">
        <div className="label mb-2">Players ({room.players.length})</div>
        <ul className="space-y-1.5">
          {room.players.map((p) => (
            <li key={p.id} className="flex items-center gap-2.5">
              <Avatar name={p.nickname} color={p.color} size={28} dim={!p.connected} />
              <span className={`flex-1 truncate ${p.connected ? '' : 'text-muted'}`}>{p.nickname}</span>
              {p.id === room.leaderId && <Crown className="size-4 text-yellow" aria-label="leader" />}
              {!p.connected && <WifiOff className="size-4 text-warning" aria-label="disconnected" />}
              {p.id !== myId && (
                <button onClick={() => run(() => actions.kick(p.id))} className="rounded-lg p-1 text-muted hover:text-error" aria-label={`Remove ${p.nickname}`}>
                  <UserX className="size-4" />
                </button>
              )}
            </li>
          ))}
        </ul>
      </section>

      {error && <ErrorNote>{error}</ErrorNote>}
      <div className="sticky bottom-3 mt-auto">
        <Button
          size="lg"
          audioRole="controller"
          className="w-full"
          icon={<Play className="size-6" />}
          disabled={!selectedMeta || needed > 0}
          loading={busy}
          onClick={async () => {
            setBusy(true);
            await run(actions.startGame);
            setBusy(false);
          }}
          data-testid="leader-start"
        >
          {!selectedMeta ? 'Pick a game' : needed > 0 ? `Need ${needed} more player${needed === 1 ? '' : 's'}` : `Start ${selectedMeta.name}`}
        </Button>
      </div>
    </div>
  );
}

/** Buttons shown to the leader after a game ends. */
export function LeaderFinishedActions({ actions }: { actions: LeaderActions }) {
  return (
    <div className="mt-8 grid w-full max-w-xs gap-3">
      <Button audioRole="controller" icon={<RotateCcw className="size-5" />} onClick={() => void actions.restartGame()} data-testid="leader-play-again">
        Play again
      </Button>
      <Button variant="secondary" audioRole="controller" icon={<LayoutGrid className="size-5" />} onClick={() => void actions.backToSelection()}>
        Choose another game
      </Button>
    </div>
  );
}

/** Small menu in the phone header so the leader can skip a round or go back to the lobby mid-game. */
export function LeaderMenu({ open, onClose, status, actions }: { open: boolean; onClose: () => void; status: RoomSnapshot['status']; actions: LeaderActions }) {
  const act = (fn: () => Promise<AckResult>) => {
    void fn();
    onClose();
  };
  return (
    <Modal open={open} onClose={onClose} title="Room leader">
      <div className="space-y-3">
        {status === 'GAME_READY' && (
          <Button variant="secondary" audioRole="controller" className="w-full" icon={<SkipForward className="size-5" />} onClick={() => act(actions.skipIntro)}>
            Skip intro
          </Button>
        )}
        {status === 'IN_GAME' && (
          <Button variant="secondary" audioRole="controller" className="w-full" icon={<SkipForward className="size-5" />} onClick={() => act(() => actions.gameAction('skip'))}>
            Skip this round
          </Button>
        )}
        <Button variant="secondary" audioRole="controller" className="w-full" icon={<RotateCcw className="size-5" />} onClick={() => act(actions.restartGame)}>
          Restart game
        </Button>
        <Button variant="secondary" audioRole="controller" className="w-full" icon={<LayoutGrid className="size-5" />} onClick={() => act(actions.backToSelection)}>
          Back to game selection
        </Button>
      </div>
    </Modal>
  );
}
