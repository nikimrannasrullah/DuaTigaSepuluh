import { useState } from 'react';
import { Lock } from 'lucide-react';
import { api } from '../services/api';
import { Button } from '../components/Button';
import { ErrorNote } from '../components/Feedback';

export function Login({ onLogin }: { onLogin: (u: string) => void }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <div className="mx-auto max-w-sm px-5 py-20">
      <div className="card p-8">
        <Lock className="mb-4 size-8 text-violet" />
        <h1 className="text-3xl font-bold">Admin sign in</h1>
        <form
          className="mt-6 space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setError(null);
            try {
              const r = await api<{ username: string }>('/api/admin/login', { method: 'POST', json: { username, password } });
              onLogin(r.username);
            } catch (err) {
              setError((err as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          <input className="input" placeholder="Username" value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" />
          <input className="input" placeholder="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
          {error && <ErrorNote>{error}</ErrorNote>}
          <Button type="submit" className="w-full" loading={busy}>Sign in</Button>
        </form>
      </div>
    </div>
  );
}
