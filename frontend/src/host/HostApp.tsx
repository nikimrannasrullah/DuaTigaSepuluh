import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { DoorOpen, LayoutGrid, MoreVertical, Plus, SkipForward, Users } from 'lucide-react';
import { getGameMeta } from '@dts/shared';
import { useHostSession } from '../sockets/useHostSession';
import { useServerOffset } from '../hooks/useServerClock';
import { useMusic } from '../audio/useAudio';
import { THEMES } from '../collections/themes';
import { GAME_UI } from '../games/registry';
import { Logo } from '../components/Logo';
import { Button } from '../components/Button';
import { ConnectionBanner, ErrorNote, Spinner } from '../components/Feedback';
import { AudioUnlockHint, SoundButton } from '../components/SoundSettings';
import { Modal } from '../components/Modal';
import { Lobby, JoinPanel } from './Lobby';
import { GameIntro } from './GameIntro';
import { StartCountdown } from './StartCountdown';
import { Results } from './Results';

/** The shared big screen: lobby → intro → countdown → game → results. */
export function HostApp() {
  const [params] = useSearchParams();
  const { status, room, view, connected, endReason, error, actions, onEvent } = useHostSession();
  const offset = useServerOffset(room?.serverNow ?? (view as { serverNow?: number } | null)?.serverNow);
  const [menu, setMenu] = useState(false);
  const [showJoin, setShowJoin] = useState(false);

  const meta = room?.selectedGame ? getGameMeta(room.selectedGame.gameId) : undefined;
  const theme = meta ? THEMES[meta.collection].music : 'platform';
  const rs = room?.status;
  // Platform-level soundtrack; individual game screens refine the mood while playing.
  useMusic(
    rs === 'IN_GAME' ? null : theme,
    rs === 'GAME_FINISHED' ? 'winner' : rs === 'GAME_STARTING' ? 'active' : 'lobby',
    meta?.id ?? 'lobby',
  );

  if (status === 'connecting' || (status === 'ready' && !room)) return <Spinner label="Creating your room…" />;
  if (status === 'error')
    return (
      <div className="mx-auto max-w-md py-20">
        <ErrorNote>{error ?? 'Could not create a room.'}</ErrorNote>
        <Button className="mt-6" onClick={actions.newRoom}>Try again</Button>
      </div>
    );
  if (status === 'ended' || !room)
    return (
      <div className="mx-auto max-w-lg py-20 text-center">
        <DoorOpen className="mx-auto size-14 text-violet" />
        <h1 className="mt-4 text-4xl font-bold">Room closed</h1>
        <p className="mt-2 text-muted">{endReason ?? 'This room has ended.'}</p>
        <div className="mt-8 flex justify-center gap-3">
          <Button icon={<Plus className="size-5" />} onClick={actions.newRoom}>Create a new room</Button>
          <Link to="/"><Button variant="secondary">Home</Button></Link>
        </div>
      </div>
    );

  const UI = meta ? GAME_UI[meta.id] : undefined;
  const inGame = rs === 'IN_GAME';

  return (
    <div className="min-h-full">
      <ConnectionBanner connected={connected} />
      <AudioUnlockHint />
      <header className="flex items-center justify-between gap-4 px-6 py-4">
        <Link to="/" aria-label="Home"><Logo size={36} textClass="text-2xl" /></Link>
        <div className="flex items-center gap-2">
          {rs !== 'WAITING_FOR_PLAYERS' && rs !== 'GAME_SELECTION' && (
            <button onClick={() => setShowJoin(true)} className="chip bg-white/5 font-display text-lg hover:bg-white/10" title="Show join code">
              <Users className="size-4" /> {room.players.filter((p) => p.connected).length} · <span className="tracking-widest text-cyan">{room.code}</span>
            </button>
          )}
          <SoundButton role="host" />
          <button onClick={() => setMenu(true)} className="rounded-xl p-2 text-muted hover:bg-white/5 hover:text-ink" aria-label="Room menu">
            <MoreVertical className="size-5" />
          </button>
        </div>
      </header>

      <main className="px-6 pb-10">
        {(rs === 'WAITING_FOR_PLAYERS' || rs === 'GAME_SELECTION') && <Lobby room={room} error={error} preselect={params.get('game')} actions={actions} />}
        {rs === 'GAME_READY' && meta && <GameIntro meta={meta} endsAt={room.introEndsAt} offset={offset} onSkip={actions.skipIntro} />}
        {rs === 'GAME_STARTING' && <StartCountdown endsAt={room.countdownEndsAt} offset={offset} label={meta?.name ?? 'Get ready'} />}
        {inGame && UI && (view ? <UI.Host view={view} room={room} offset={offset} action={actions.gameAction} onEvent={onEvent} /> : <Spinner label="Loading game…" />)}
        {rs === 'GAME_FINISHED' && room.results && <Results results={room.results} meta={meta} onPlayAgain={actions.restartGame} onBack={actions.backToSelection} />}
      </main>

      <Modal open={showJoin} onClose={() => setShowJoin(false)} title="Invite more players">
        <JoinPanel code={room.code} compact />
      </Modal>

      <Modal open={menu} onClose={() => setMenu(false)} title="Room">
        <div className="space-y-3">
          {inGame && (
            <Button variant="secondary" className="w-full" icon={<SkipForward className="size-5" />} onClick={() => { void actions.gameAction('skip'); setMenu(false); }}>
              Skip this round
            </Button>
          )}
          {(inGame || rs === 'GAME_READY' || rs === 'GAME_STARTING' || rs === 'GAME_FINISHED') && (
            <>
              <Button variant="secondary" className="w-full" icon={<SkipForward className="size-5 rotate-180" />} onClick={() => { void actions.restartGame(); setMenu(false); }}>
                Restart game
              </Button>
              <Button variant="secondary" className="w-full" icon={<LayoutGrid className="size-5" />} onClick={() => { void actions.backToSelection(); setMenu(false); }}>
                Back to game selection
              </Button>
            </>
          )}
          <Button variant="danger" className="w-full" icon={<DoorOpen className="size-5" />} onClick={() => { void actions.endRoom(); setMenu(false); }} data-testid="end-room">
            End room for everyone
          </Button>
        </div>
      </Modal>
    </div>
  );
}
