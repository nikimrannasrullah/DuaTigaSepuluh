import { useEffect, useState } from 'react';
import { BarChart3, Gamepad2, HelpCircle, LogOut, PenTool } from 'lucide-react';
import { api } from '../services/api';
import { Spinner } from '../components/Feedback';
import { Login } from './Login';
import { Dashboard } from './Dashboard';
import { GamesAdmin } from './GamesAdmin';
import { QuestionsAdmin } from './QuestionsAdmin';
import { WordsAdmin } from './WordsAdmin';

const TABS = [
  { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
  { id: 'games', label: 'Games', icon: Gamepad2 },
  { id: 'questions', label: 'Questions', icon: HelpCircle },
  { id: 'words', label: 'Drawing words', icon: PenTool },
] as const;

type Tab = (typeof TABS)[number]['id'];

export function AdminApp() {
  const [user, setUser] = useState<string | null | undefined>(undefined);
  const [tab, setTab] = useState<Tab>('dashboard');

  useEffect(() => {
    api<{ username: string }>('/api/admin/me')
      .then((r) => setUser(r.username))
      .catch(() => setUser(null));
  }, []);

  if (user === undefined) return <Spinner />;
  if (user === null) return <Login onLogin={setUser} />;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold">Admin</h1>
          <p className="text-muted">Signed in as {user}</p>
        </div>
        <button
          onClick={async () => {
            await api('/api/admin/logout', { method: 'POST' });
            setUser(null);
          }}
          className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-muted hover:bg-white/5 hover:text-ink"
        >
          <LogOut className="size-4" /> Sign out
        </button>
      </div>
      <div className="mb-6 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)} className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 font-semibold transition ${tab === t.id ? 'bg-purple text-white' : 'bg-white/5 text-muted hover:text-ink'}`}>
            <t.icon className="size-4" /> {t.label}
          </button>
        ))}
      </div>
      {tab === 'dashboard' && <Dashboard />}
      {tab === 'games' && <GamesAdmin />}
      {tab === 'questions' && <QuestionsAdmin />}
      {tab === 'words' && <WordsAdmin />}
    </div>
  );
}
