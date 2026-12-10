import { useState } from 'react';
import { LogIn } from 'lucide-react';
import { NICKNAME_MAX, ROOM_CODE_LENGTH, normalizeRoomCode, validateNickname } from '@dts/shared';
import { Button } from '../components/Button';
import { ErrorNote } from '../components/Feedback';
import { Logo } from '../components/Logo';
import { KEYS, loadRaw } from '../services/storage';
import { checkRoom } from '../services/api';
import type { AckResult } from '../sockets/socket';

export function JoinForm({ initialCode, onJoin, notice }: { initialCode: string; onJoin: (code: string, nickname: string) => Promise<AckResult>; notice?: string | null }) {
  const [code, setCode] = useState(normalizeRoomCode(initialCode));
  const [nickname, setNickname] = useState(loadRaw<string>(KEYS.lastNickname) ?? '');
  const [error, setError] = useState<string | null>(notice ?? null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (code.length !== ROOM_CODE_LENGTH) return setError('Enter the 4-letter room code shown on the big screen.');
    const v = validateNickname(nickname);
    if (!v.ok) return setError(v.error);
    setBusy(true);
    try {
      const info = await checkRoom(code).catch(() => null);
      if (!info) return setError('Room not found. Check the code and try again.');
      if (info.full) return setError(`This room is full (${info.maxPlayers} players).`);
      const res = await onJoin(code, v.value);
      if (!res.ok) setError(res.error);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-full max-w-sm flex-col justify-center px-5 py-10">
      <div className="mb-10 text-center">
        <Logo size={44} textClass="text-2xl" className="justify-center" />
        <p className="mt-3 text-muted">Join the game on the big screen.</p>
      </div>
      <form onSubmit={submit} className="space-y-5">
        <label className="block">
          <span className="label">Room code</span>
          <input
            className="input mt-2 text-center font-display text-4xl font-bold uppercase tracking-[0.3em]"
            value={code}
            onChange={(e) => setCode(normalizeRoomCode(e.target.value))}
            placeholder="ABCD"
            autoCapitalize="characters"
            autoComplete="off"
            inputMode="text"
            maxLength={ROOM_CODE_LENGTH}
            aria-label="Room code"
            data-testid="join-code"
          />
        </label>
        <label className="block">
          <span className="label">Your nickname</span>
          <input
            className="input mt-2 text-xl"
            value={nickname}
            onChange={(e) => setNickname(e.target.value.slice(0, NICKNAME_MAX))}
            placeholder="e.g. Aina"
            maxLength={NICKNAME_MAX}
            autoComplete="nickname"
            aria-label="Nickname"
            data-testid="join-nickname"
          />
        </label>
        {error && <ErrorNote>{error}</ErrorNote>}
        <Button type="submit" size="lg" className="w-full" icon={<LogIn className="size-5" />} loading={busy} audioRole="controller" data-testid="join-submit">
          Join
        </Button>
      </form>
    </div>
  );
}
