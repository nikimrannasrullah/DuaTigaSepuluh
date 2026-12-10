import { useEffect, useState } from 'react';
import { Download, Plus, Trash2, Upload } from 'lucide-react';
import { api } from '../services/api';
import { Button } from '../components/Button';
import { ErrorNote, Spinner } from '../components/Feedback';
import { downloadJson, pickJsonFile } from './download';

interface Word {
  id: number;
  word: string;
  difficulty: 'easy' | 'medium' | 'hard';
  active: boolean;
}

export function WordsAdmin() {
  const [words, setWords] = useState<Word[] | null>(null);
  const [search, setSearch] = useState('');
  const [draft, setDraft] = useState({ word: '', difficulty: 'easy' as Word['difficulty'] });
  const [error, setError] = useState<string | null>(null);
  const load = () => api<{ words: Word[] }>(`/api/admin/words?search=${encodeURIComponent(search)}`).then((r) => setWords(r.words)).catch((e) => setError(e.message));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => void load(), [search]);

  const act = async (fn: () => Promise<unknown>) => {
    setError(null);
    try {
      await fn();
      await load();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <div className="space-y-4">
      <div className="card flex flex-wrap items-center gap-3 p-4">
        <input className="input max-w-xs" placeholder="Search words…" value={search} onChange={(e) => setSearch(e.target.value)} />
        <form
          className="flex flex-wrap gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!draft.word.trim()) return;
            void act(() => api('/api/admin/words', { method: 'POST', json: { ...draft, language: 'en', active: true } })).then(() => setDraft({ ...draft, word: '' }));
          }}
        >
          <input className="input w-48" placeholder="New word" value={draft.word} onChange={(e) => setDraft({ ...draft, word: e.target.value })} maxLength={40} />
          <select className="input w-32 py-2.5" value={draft.difficulty} onChange={(e) => setDraft({ ...draft, difficulty: e.target.value as Word['difficulty'] })}>
            <option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option>
          </select>
          <Button size="md" type="submit" icon={<Plus className="size-4" />}>Add</Button>
        </form>
        <div className="ml-auto flex gap-2">
          <Button size="sm" variant="secondary" icon={<Download className="size-4" />} onClick={() => downloadJson('/api/admin/words/export', 'duatigasepuluh-drawing-words.json')}>Export</Button>
          <Button size="sm" variant="secondary" icon={<Upload className="size-4" />} onClick={() => act(async () => api('/api/admin/words/import', { method: 'POST', json: await pickJsonFile() }))}>Import</Button>
        </div>
      </div>
      {error && <ErrorNote>{error}</ErrorNote>}
      {!words ? (
        <Spinner />
      ) : (
        <div className="card p-4">
          <div className="mb-3 text-sm text-muted">{words.length} words</div>
          <div className="flex flex-wrap gap-2">
            {words.map((w) => (
              <span key={w.id} className={`chip bg-white/5 ${w.active ? '' : 'opacity-50'}`}>
                <span className={w.difficulty === 'easy' ? 'text-success' : w.difficulty === 'medium' ? 'text-warning' : 'text-error'}>●</span>
                {w.word}
                <button
                  onClick={() => window.confirm(`Delete “${w.word}”?`) && act(() => api(`/api/admin/words/${w.id}`, { method: 'DELETE' }))}
                  className="ml-1 rounded p-0.5 text-muted hover:text-error"
                  aria-label={`Delete ${w.word}`}
                >
                  <Trash2 className="size-3.5" />
                </button>
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
