import { AnimatePresence, motion } from 'framer-motion';
import { Check, Clock, Crown, Play, Settings2, UserX, Users, WifiOff } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { COLLECTIONS, COLLECTION_ORDER, type CollectionId, type GameId, type GameSettings, type RoomSnapshot } from '@dts/shared';
import { QRCode } from '../components/QRCode';
import { Avatar } from '../components/Avatar';
import { Button } from '../components/Button';
import { ErrorNote } from '../components/Feedback';
import { THEMES, playersLabel } from '../collections/themes';
import { useCatalog } from '../hooks/useCatalog';
import { useJoinBase } from '../hooks/useJoinUrl';
import { GameSettingsPanel } from './GameSettingsPanel';
import { MixedModeCard } from './MixedModeCard';
import type { AckResult } from '../sockets/socket';

interface Props {
  room: RoomSnapshot;
  error: string | null;
  preselect: string | null;
  actions: {
    selectGame: (id: GameId | null, settings?: GameSettings) => Promise<AckResult>;
    startGame: () => Promise<AckResult>;
    kick: (id: string) => Promise<AckResult>;
  };
}

export function JoinPanel({ code, compact = false }: { code: string; compact?: boolean }) {
  const { base } = useJoinBase();
  const url = `${base}/play/${code}`;
  const display = base.replace(/^https?:\/\//, '');
  return (
    <div className={`card flex flex-col items-center text-center ${compact ? 'p-5' : 'p-8'}`}>
      <div className="label">Scan to join</div>
      <div className="mt-4">
        <QRCode value={url} size={compact ? 180 : 260} />
      </div>
      <div className="mt-6 text-muted">or go to</div>
      <div className="mt-1 break-all font-display text-xl font-semibold text-cyan">{display}/play</div>
      <div className="mt-4 label">Room code</div>
      <div className="mt-1 font-display text-7xl font-bold tracking-[0.18em] text-ink" data-testid="room-code">
        {code}
      </div>
    </div>
  );
}

export function Lobby({ room, error, preselect, actions }: Props) {
  const { games } = useCatalog();
  const selected = room.selectedGame;
  const selectedMeta = games.find((g) => g.id === selected?.gameId) ?? null;
  const [tab, setTab] = useState<CollectionId>(selectedMeta?.collection ?? 'knowledge');
  const [starting, setStarting] = useState(false);
  const connected = room.players.filter((p) => p.connected).length;
  // Follow the selection when the room leader picks a game from their phone.
  useEffect(() => {
    if (selectedMeta) setTab(selectedMeta.collection);
  }, [selectedMeta?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (preselect && !selected) {
      const g = games.find((x) => x.id === preselect);
      if (g) {
        setTab(g.collection);
        void actions.selectGame(g.id, g.defaults);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preselect, games.length]);

  // Local copy so quick successive changes never overwrite each other while waiting for the server echo.
  const [settings, setSettings] = useState<GameSettings>(selected?.settings ?? {});
  const serverSettings = JSON.stringify(selected?.settings ?? {});
  useEffect(() => setSettings(selected?.settings ?? {}), [serverSettings, selected?.gameId]); // eslint-disable-line react-hooks/exhaustive-deps
  const changeSettings = (next: GameSettings) => {
    setSettings(next);
    if (selectedMeta) void actions.selectGame(selectedMeta.id, next);
  };
  const pick = (id: GameId) => {
    const g = games.find((x) => x.id === id);
    if (!g) return;
    void actions.selectGame(id, selected?.gameId === id ? settings : g.defaults);
  };
  const needed = selectedMeta ? Math.max(0, selectedMeta.minPlayers - connected) : 0;
  const tabGames = useMemo(() => games.filter((g) => g.collection === tab && g.id !== 'mixed'), [games, tab]);

  return (
    <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
      <div className="space-y-6">
        <JoinPanel code={room.code} />
      </div>

      <div className="space-y-6">
        {/* Players */}
        <section className="card p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-2xl font-bold">
              <Users className="size-6 text-violet" /> Players
            </h2>
            <span className="chip bg-white/5 font-display text-lg" data-testid="player-count">
              {room.players.length} / {room.maxPlayers}
            </span>
          </div>
          {room.leaderId && (
            <p className="-mt-2 mb-3 flex items-center gap-1.5 text-sm text-muted">
              <Crown className="size-4 text-yellow" /> {room.players.find((p) => p.id === room.leaderId)?.nickname} is the room leader and can also choose and start games from their phone.
            </p>
          )}
          {room.players.length === 0 ? (
            <div className="rounded-2xl border-2 border-dashed border-white/10 py-10 text-center text-muted">Waiting for players to join…</div>
          ) : (
            <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-4">
              <AnimatePresence>
                {room.players.map((p) => (
                  <motion.li
                    key={p.id}
                    layout
                    initial={{ opacity: 0, scale: 0.6 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.6 }}
                    transition={{ type: 'spring', stiffness: 400, damping: 25 }}
                    className="group flex items-center gap-2.5 rounded-2xl bg-white/5 p-2.5"
                  >
                    <Avatar name={p.nickname} color={p.color} size={36} dim={!p.connected} />
                    <span className={`flex-1 truncate font-semibold ${p.connected ? '' : 'text-muted'}`}>{p.nickname}</span>
                    {p.id === room.leaderId && <Crown className="size-4 text-yellow" aria-label="room leader" />}
                    {!p.connected && <WifiOff className="size-4 text-warning" aria-label="disconnected" />}
                    <button
                      onClick={() => actions.kick(p.id)}
                      className="rounded-lg p-1 text-muted opacity-0 transition hover:bg-error/20 hover:text-error focus:opacity-100 group-hover:opacity-100"
                      aria-label={`Remove ${p.nickname}`}
                      title="Remove player"
                    >
                      <UserX className="size-4" />
                    </button>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          )}
        </section>

        {/* Game picker */}
        <section className="card p-6">
          <h2 className="mb-4 text-2xl font-bold">Choose a game</h2>
          {games.some((g) => g.id === 'mixed') && <MixedModeCard active={selected?.gameId === 'mixed'} onPick={() => pick('mixed')} />}
          <div className="mb-5 flex flex-wrap gap-2" role="tablist">
            {COLLECTION_ORDER.map((id) => {
              const t = THEMES[id];
              return (
                <button
                  key={id}
                  role="tab"
                  aria-selected={tab === id}
                  onClick={() => setTab(id)}
                  className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 font-display font-semibold transition ${tab === id ? `bg-gradient-to-br ${t.gradient} text-bg` : 'bg-white/5 text-muted hover:text-ink'}`}
                >
                  <t.icon className="size-5" /> {COLLECTIONS[id].name}
                </button>
              );
            })}
          </div>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {tabGames.map((g) => {
              const active = selected?.gameId === g.id;
              const t = THEMES[g.collection];
              return (
                <button
                  key={g.id}
                  onClick={() => pick(g.id)}
                  className={`relative rounded-2xl border p-4 text-left transition ${active ? `border-transparent ring-2 ${t.ring} ${t.soft}` : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.06]'}`}
                  data-testid={`pick-${g.id}`}
                >
                  {active && <Check className={`absolute right-3 top-3 size-5 ${t.text}`} />}
                  <div className="font-display text-xl font-bold">{g.name}</div>
                  <div className="mt-1 text-sm text-muted">{g.tagline}</div>
                  <div className="mt-3 flex gap-3 text-xs text-muted">
                    <span className="inline-flex items-center gap-1"><Users className="size-3.5" /> {playersLabel(g.minPlayers, g.maxPlayers, g.id)}</span>
                    <span className="inline-flex items-center gap-1"><Clock className="size-3.5" /> {g.duration}</span>
                  </div>
                </button>
              );
            })}
            {tabGames.length === 0 && <p className="text-muted">More games for this collection are coming soon.</p>}
          </div>
        </section>

        {/* Settings + start */}
        {selectedMeta && (
          <section className="card p-6">
            <h2 className="mb-4 flex items-center gap-2 text-2xl font-bold">
              <Settings2 className="size-6 text-cyan" /> {selectedMeta.name} settings
            </h2>
            <GameSettingsPanel fields={selectedMeta.settings} values={settings} onChange={changeSettings} />
          </section>
        )}
        {error && <ErrorNote>{error}</ErrorNote>}
        <div className="flex flex-wrap items-center justify-end gap-4">
          {selectedMeta && needed > 0 && <span className="text-muted">Waiting for {needed} more player{needed === 1 ? '' : 's'}…</span>}
          {!selectedMeta && <span className="text-muted">Pick a game to start.</span>}
          <Button
            size="xl"
            icon={<Play className="size-7" />}
            disabled={!selectedMeta || needed > 0}
            loading={starting}
            onClick={async () => {
              setStarting(true);
              await actions.startGame();
              setStarting(false);
            }}
            data-testid="start-game"
          >
            Start Game
          </Button>
        </div>
      </div>
    </div>
  );
}
