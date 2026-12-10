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
  category: string | null;
  hint: string | null;
  language: string;
  active: boolean;
}

export function WordsAdmin() {
  const [words, setWords] = useState<Word[] | null>(null);
  const [search, setSearch] = useState('');
  const [draft, setDraft] = useState({ word: '', hint: '', difficulty: 'easy' as Word['difficulty'] });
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
            void act(() => api('/api/admin/words', { method: 'POST', json: { ...draft, language: 'en', active: true } })).then(() => setDraft({ ...draft, word: '', hint: '' }));
          }}
        >
          <input className="input w-48" placeholder="New word" value={draft.word} onChange={(e) => setDraft({ ...draft, word: e.target.value })} maxLength={40} />
          <input className="input w-64" placeholder="Subtle hint (optional)" value={draft.hint} onChange={(e) => setDraft({ ...draft, hint: e.target.value })} maxLength={80} />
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
          <div className="mb-3 text-xs text-muted">Hints are shown to guessers while someone draws. Keep them subtle and never include the word. Click a hint to edit it.</div>
          <ul className="divide-y divide-white/5">
            {words.map((w) => (
              <li key={w.id} className={`flex items-center gap-3 py-1.5 ${w.active ? '' : 'opacity-50'}`}>
                <span className={w.difficulty === 'easy' ? 'text-success' : w.difficulty === 'medium' ? 'text-warning' : 'text-error'} title={w.difficulty}>●</span>
                <span className="w-40 shrink-0 truncate font-semibold">{w.word}</span>
                <input
                  className="min-w-0 flex-1 rounded-lg bg-transparent px-2 py-1 text-sm text-muted outline-none hover:bg-white/5 focus:bg-white/5 focus:text-ink"
                  defaultValue={w.hint ?? ''}
                  placeholder="Add a hint…"
                  maxLength={80}
                  aria-label={`Hint for ${w.word}`}
                  onBlur={(e) => {
                    const hint = e.target.value.trim();
                    if (hint === (w.hint ?? '')) return;
                    void act(() => api(`/api/admin/words/${w.id}`, { method: 'PUT', json: { word: w.word, difficulty: w.difficulty, category: w.category, hint: hint || null, language: w.language, active: w.active } }));
                  }}
                />
                <button
                  onClick={() => window.confirm(`Delete “${w.word}”?`) && act(() => api(`/api/admin/words/${w.id}`, { method: 'DELETE' }))}
                  className="rounded p-1 text-muted hover:text-error"
                  aria-label={`Delete ${w.word}`}
                >
                  <Trash2 className="size-4" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
