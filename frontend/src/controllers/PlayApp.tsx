import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Crown, Hourglass, LogOut, Trophy, UserX } from 'lucide-react';
import { getGameMeta } from '@dts/shared';
import { usePlayerSession } from '../sockets/usePlayerSession';
import { useRemaining, useServerOffset } from '../hooks/useServerClock';
import { GAME_UI } from '../games/registry';
import { Avatar } from '../components/Avatar';
import { Button } from '../components/Button';
import { ConnectionBanner, Spinner } from '../components/Feedback';
import { SoundButton } from '../components/SoundSettings';
import { THEMES } from '../collections/themes';
import { getAudio } from '../audio/AudioManager';
import { JoinForm } from './JoinForm';
import { LeaderBadge, LeaderFinishedActions, LeaderLobby, LeaderMenu } from './LeaderControls';

/** The phone controller. The controller UI itself comes from the selected game module. */
export function PlayApp() {
  const params = useParams();
  const s = usePlayerSession(params.code ?? '');
  const offset = useServerOffset(s.room?.serverNow ?? (s.view as { serverNow?: number } | null)?.serverNow);
  const audio = getAudio('controller');
  const prevStatus = useRef<string | undefined>(undefined);
  const [leaderMenu, setLeaderMenu] = useState(false);

  useEffect(() => {
    const st = s.room?.status;
    if (st && st !== prevStatus.current) {
      if (st === 'GAME_STARTING') audio.vibrate(80);
      if (st === 'GAME_FINISHED') audio.sfx('gameEnd');
      prevStatus.current = st;
    }
  }, [s.room?.status, audio]);

  useEffect(() => {
    if (s.status === 'joined' && s.code && window.location.pathname !== `/play/${s.code}`) window.history.replaceState(null, '', `/play/${s.code}`);
  }, [s.status, s.code]);

  if (s.status === 'connecting') return <Spinner label="Connecting…" />;
  if (s.status === 'join') return <JoinForm initialCode={s.code || params.code || ''} onJoin={s.join} />;
  if (s.status === 'kicked' || s.status === 'ended')
    return (
      <div className="mx-auto flex min-h-full max-w-sm flex-col items-center justify-center px-6 text-center">
        <UserX className="size-14 text-warning" />
        <h1 className="mt-4 text-3xl font-bold">{s.status === 'kicked' ? 'You were removed from the room' : 'Room closed'}</h1>
        <p className="mt-2 text-muted">{s.status === 'kicked' ? 'The host removed you. You can join again if they let you back in.' : s.endReason}</p>
        <Button className="mt-8" audioRole="controller" onClick={() => s.setStatus('join')}>Join a room</Button>
      </div>
    );

  const room = s.room;
  const me = s.me;
  if (!room || !me) return <Spinner label="Joining…" />;
  const meta = room.selectedGame ? getGameMeta(room.selectedGame.gameId) : undefined;
  const UI = meta ? GAME_UI[meta.id] : undefined;
  const t = meta ? THEMES[meta.collection] : null;
  const myEntry = room.results?.leaderboard.find((e) => e.playerId === me.id);
  const leaderName = room.players.find((p) => p.id === room.leaderId)?.nickname;
  const inLobby = room.status === 'WAITING_FOR_PLAYERS' || room.status === 'GAME_SELECTION';

  return (
    <div className="flex min-h-full flex-col no-select">
      <ConnectionBanner connected={s.connected} />
      <header className="flex items-center gap-3 border-b border-white/5 px-4 py-3">
        <Avatar name={me.nickname} color={me.color} size={36} />
        <div className="min-w-0 flex-1">
          <div className="truncate font-display text-lg font-bold leading-tight" data-testid="me-name">{me.nickname}</div>
          <div className="text-xs text-muted">
            Room <span className="font-semibold tracking-widest text-cyan">{room.code}</span> · <span className={s.connected ? 'text-success' : 'text-warning'}>{s.connected ? 'Connected' : 'Reconnecting'}</span>
          </div>
        </div>
        {room.status !== 'WAITING_FOR_PLAYERS' && room.status !== 'GAME_SELECTION' && (
          <div className="text-right">
            <div className="text-[10px] uppercase tracking-wider text-muted">Score</div>
            <div className="font-display text-xl font-bold tabular-nums">{me.score.toLocaleString()}</div>
          </div>
        )}
        {s.isLeader && !inLobby && room.status !== 'GAME_FINISHED' && (
          <button onClick={() => setLeaderMenu(true)} className="rounded-xl p-2 text-yellow hover:bg-white/5" aria-label="Room leader menu" data-testid="leader-menu">
            <Crown className="size-5" />
          </button>
        )}
        <SoundButton role="controller" className="px-2" />
      </header>
      <LeaderMenu open={leaderMenu} onClose={() => setLeaderMenu(false)} status={room.status} actions={s.leader} />

      <main className="flex flex-1 flex-col">
        <AnimatePresence mode="wait">
          <motion.div key={room.status} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex flex-1 flex-col">
            {inLobby && s.isLeader && <LeaderLobby room={room} myId={me.id} actions={s.leader} />}
            {inLobby && !s.isLeader && (
              <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
                <Hourglass className="size-12 animate-pulse text-violet" />
                <h1 className="mt-5 text-3xl font-bold">You're in!</h1>
                <p className="mt-2 text-lg text-muted">Waiting for {leaderName ? `${leaderName} (room leader)` : 'the host'} to start{meta ? ` ${meta.name}` : ''}…</p>
                <p className="mt-8 text-sm text-muted">{room.players.length} player{room.players.length === 1 ? '' : 's'} in the room</p>
                <button onClick={s.leave} className="mt-10 inline-flex items-center gap-1.5 text-sm text-muted underline-offset-4 hover:underline">
                  <LogOut className="size-4" /> Leave room
                </button>
              </div>
            )}
            {room.status === 'GAME_READY' && meta && t && (
              <div className="flex flex-1 flex-col justify-center px-6">
                <div className={`label ${t.text}`}>Get ready</div>
                <h1 className="mt-1 text-4xl font-bold">{meta.name}</h1>
                <ol className="mt-6 space-y-3">
                  {meta.instructions.map((l, i) => (
                    <li key={l} className="card flex gap-3 p-4">
                      <span className={`font-display text-2xl font-bold ${t.text}`}>{i + 1}</span>
                      <span>{l}</span>
                    </li>
                  ))}
                </ol>
                <p className="mt-5 text-sm text-muted"><span className="font-semibold text-ink">Controls: </span>{meta.controls}</p>
                {s.isLeader && (
                  <Button className="mt-6" variant="secondary" audioRole="controller" onClick={() => void s.leader.skipIntro()} data-testid="leader-skip-intro">
                    Skip intro
                  </Button>
                )}
              </div>
            )}
            {room.status === 'GAME_STARTING' && <PhoneCountdown endsAt={room.countdownEndsAt} offset={offset} />}
            {room.status === 'IN_GAME' && UI && (s.view ? <UI.Controller view={s.view} room={room} me={me} offset={offset} send={s.send} sendFast={s.sendFast} onEvent={s.onEvent} /> : <Spinner label="Loading…" />)}
            {room.status === 'GAME_FINISHED' && (
              <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
                <Trophy className={`size-16 ${myEntry?.rank === 1 ? 'text-yellow' : 'text-violet'}`} />
                <div className="mt-4 label">You finished</div>
                <div className="font-display text-7xl font-bold">#{myEntry?.rank ?? '–'}</div>
                <div className="mt-1 text-xl text-muted">{(myEntry?.score ?? 0).toLocaleString()} points</div>
                {s.isLeader ? (
                  <>
                    <div className="mt-8"><LeaderBadge /></div>
                    <LeaderFinishedActions actions={s.leader} />
                  </>
                ) : (
                  <p className="mt-10 text-muted">Look at the big screen! Waiting for {leaderName ?? 'the host'}…</p>
                )}
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}

function PhoneCountdown({ endsAt, offset }: { endsAt: number | null; offset: number }) {
  const n = Math.ceil(useRemaining(endsAt, offset, 50) / 1000);
  return (
    <div className="flex flex-1 items-center justify-center">
      <motion.div key={n} initial={{ scale: 1.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-gradient-to-br from-violet via-pink to-cyan bg-clip-text font-display text-[9rem] font-bold text-transparent">
        {n > 0 ? n : 'GO!'}
      </motion.div>
    </div>
  );
}
