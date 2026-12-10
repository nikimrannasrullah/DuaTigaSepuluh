import { useCallback, useEffect, useState } from 'react';
import { Download, Pencil, Plus, Trash2, Upload } from 'lucide-react';
import { QUESTION_CATEGORIES } from '@dts/shared';
import { api } from '../services/api';
import { Button } from '../components/Button';
import { ErrorNote, Spinner } from '../components/Feedback';
import { Modal } from '../components/Modal';
import { downloadJson, pickJsonFile } from './download';

type QType = 'multiple_choice' | 'true_false' | 'numeric' | 'text';
interface Question {
  id?: number;
  category: string;
  type: QType;
  difficulty: 'easy' | 'medium' | 'hard';
  language: string;
  text: string;
  choices?: string[];
  answer: number | boolean | string[];
  tolerance?: number | null;
  unit?: string | null;
  explanation?: string | null;
  active: boolean;
}

const TYPE_LABEL: Record<QType, string> = { multiple_choice: 'Multiple choice', true_false: 'True / false', numeric: 'Numeric', text: 'Text' };
const blank = (): Question => ({ category: QUESTION_CATEGORIES[0], type: 'multiple_choice', difficulty: 'easy', language: 'en', text: '', choices: ['', '', '', ''], answer: 0, active: true });

function answerLabel(q: Question): string {
  if (q.type === 'multiple_choice') return q.choices?.[q.answer as number] ?? '?';
  if (q.type === 'true_false') return q.answer ? 'True' : 'False';
  if (q.type === 'numeric') return `${q.answer}${q.unit ? ` ${q.unit}` : ''}${q.tolerance ? ` (±${q.tolerance})` : ''}`;
  return (q.answer as string[]).join(' / ');
}

export function QuestionsAdmin() {
  const [data, setData] = useState<{ total: number; page: number; pageSize: number; questions: Question[] } | null>(null);
  const [filters, setFilters] = useState({ search: '', category: '', difficulty: '', type: '', page: 1 });
  const [editing, setEditing] = useState<Question | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(() => {
    const qs = new URLSearchParams(Object.entries(filters).filter(([, v]) => v !== '' && v !== 0).map(([k, v]) => [k, String(v)]));
    api<typeof data & object>(`/api/admin/questions?${qs}`).then(setData).catch((e) => setError(e.message));
  }, [filters]);
  useEffect(load, [load]);

  const remove = async (q: Question) => {
    if (!window.confirm(`Delete this question?\n\n${q.text}`)) return;
    await api(`/api/admin/questions/${q.id}`, { method: 'DELETE' });
    load();
  };

  return (
    <div className="space-y-4">
      <div className="card flex flex-wrap items-end gap-3 p-4">
        <input className="input max-w-xs" placeholder="Search questions…" value={filters.search} onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })} />
        <select className="input max-w-[12rem] py-2.5" value={filters.category} onChange={(e) => setFilters({ ...filters, category: e.target.value, page: 1 })}>
          <option value="">All categories</option>
          {QUESTION_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
        <select className="input max-w-[10rem] py-2.5" value={filters.difficulty} onChange={(e) => setFilters({ ...filters, difficulty: e.target.value, page: 1 })}>
          <option value="">Any difficulty</option>
          <option value="easy">Easy</option>
          <option value="medium">Medium</option>
          <option value="hard">Hard</option>
        </select>
        <select className="input max-w-[12rem] py-2.5" value={filters.type} onChange={(e) => setFilters({ ...filters, type: e.target.value, page: 1 })}>
          <option value="">Any type</option>
          {Object.entries(TYPE_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <div className="ml-auto flex gap-2">
          <Button size="sm" variant="secondary" icon={<Download className="size-4" />} onClick={() => downloadJson('/api/admin/questions/export', 'duatigasepuluh-questions.json')}>Export</Button>
          <Button
            size="sm"
            variant="secondary"
            icon={<Upload className="size-4" />}
            onClick={async () => {
              try {
                const json = await pickJsonFile();
                const r = await api<{ created: number; skipped: number }>('/api/admin/questions/import', { method: 'POST', json });
                setNotice(`Imported ${r.created} question(s), skipped ${r.skipped} duplicate(s).`);
                load();
              } catch (e) {
                setError((e as Error).message);
              }
            }}
          >
            Import
          </Button>
          <Button size="sm" icon={<Plus className="size-4" />} onClick={() => setEditing(blank())}>Add question</Button>
        </div>
      </div>
      {error && <ErrorNote>{error}</ErrorNote>}
      {notice && <div className="rounded-2xl bg-success/15 px-4 py-3 text-sm text-success">{notice}</div>}
      {!data ? (
        <Spinner />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="text-muted">
              <tr>
                <th className="p-3">Question</th><th className="p-3">Answer</th><th className="p-3">Category</th><th className="p-3">Type</th><th className="p-3">Level</th><th className="p-3" />
              </tr>
            </thead>
            <tbody>
              {data.questions.map((q) => (
                <tr key={q.id} className={`border-t border-white/5 ${q.active ? '' : 'opacity-50'}`}>
                  <td className="max-w-md p-3">{q.text}</td>
                  <td className="p-3 text-success">{answerLabel(q)}</td>
                  <td className="p-3 text-muted">{q.category}</td>
                  <td className="p-3 text-muted">{TYPE_LABEL[q.type]}</td>
                  <td className="p-3 capitalize text-muted">{q.difficulty}</td>
                  <td className="whitespace-nowrap p-3 text-right">
                    <button className="rounded-lg p-2 text-muted hover:bg-white/5 hover:text-ink" onClick={() => setEditing(q)} aria-label="Edit"><Pencil className="size-4" /></button>
                    <button className="rounded-lg p-2 text-muted hover:bg-error/15 hover:text-error" onClick={() => remove(q)} aria-label="Delete"><Trash2 className="size-4" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="flex items-center justify-between p-3 text-sm text-muted">
            <span>{data.total} questions</span>
            <div className="flex gap-2">
              <Button size="sm" variant="ghost" disabled={data.page <= 1} onClick={() => setFilters({ ...filters, page: data.page - 1 })}>Previous</Button>
              <span className="self-center">Page {data.page} of {Math.max(1, Math.ceil(data.total / data.pageSize))}</span>
              <Button size="sm" variant="ghost" disabled={data.page * data.pageSize >= data.total} onClick={() => setFilters({ ...filters, page: data.page + 1 })}>Next</Button>
            </div>
          </div>
        </div>
      )}
      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing?.id ? 'Edit question' : 'New question'} wide>
        {editing && (
          <QuestionForm
            initial={editing}
            onSaved={() => {
              setEditing(null);
              load();
            }}
          />
        )}
      </Modal>
    </div>
  );
}

function QuestionForm({ initial, onSaved }: { initial: Question; onSaved: () => void }) {
  const [q, setQ] = useState<Question>(initial);
  const [error, setError] = useState<string | null>(null);
  const setType = (type: QType) => {
    const answer = type === 'multiple_choice' ? 0 : type === 'true_false' ? true : type === 'numeric' ? 0 : [''];
    setQ({ ...q, type, answer, choices: type === 'multiple_choice' ? q.choices ?? ['', '', '', ''] : undefined });
  };
  const save = async () => {
    setError(null);
    const body = { ...q, choices: q.type === 'multiple_choice' ? q.choices?.filter((c) => c.trim()) : undefined, answer: q.type === 'text' ? (q.answer as string[]).filter((a) => a.trim()) : q.answer };
    delete (body as { id?: number }).id;
    try {
      await api(q.id ? `/api/admin/questions/${q.id}` : '/api/admin/questions', { method: q.id ? 'PUT' : 'POST', json: body });
      onSaved();
    } catch (e) {
      setError((e as Error).message);
    }
  };
  return (
    <div className="space-y-4">
      <label className="block">
        <span className="label">Question</span>
        <textarea className="input mt-2 min-h-24" value={q.text} onChange={(e) => setQ({ ...q, text: e.target.value })} maxLength={300} />
      </label>
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="block">
          <span className="label">Type</span>
          <select className="input mt-2 py-2.5" value={q.type} onChange={(e) => setType(e.target.value as QType)}>
            {Object.entries(TYPE_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
        <label className="block">
          <span className="label">Category</span>
          <input className="input mt-2" list="categories" value={q.category} onChange={(e) => setQ({ ...q, category: e.target.value })} />
          <datalist id="categories">{QUESTION_CATEGORIES.map((c) => <option key={c} value={c} />)}</datalist>
        </label>
        <label className="block">
          <span className="label">Difficulty</span>
          <select className="input mt-2 py-2.5" value={q.difficulty} onChange={(e) => setQ({ ...q, difficulty: e.target.value as Question['difficulty'] })}>
            <option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option>
          </select>
        </label>
      </div>
      {q.type === 'multiple_choice' && (
        <div className="space-y-2">
          <span className="label">Choices (select the correct one)</span>
          {(q.choices ?? []).map((c, i) => (
            <div key={i} className="flex items-center gap-2">
              <input type="radio" name="correct" checked={q.answer === i} onChange={() => setQ({ ...q, answer: i })} className="size-5 accent-success" aria-label={`Choice ${i + 1} is correct`} />
              <input className="input" value={c} onChange={(e) => setQ({ ...q, choices: q.choices!.map((x, j) => (j === i ? e.target.value : x)) })} placeholder={`Choice ${i + 1}`} />
            </div>
          ))}
        </div>
      )}
      {q.type === 'true_false' && (
        <div className="flex gap-3">
          {[true, false].map((v) => (
            <Button key={String(v)} variant={q.answer === v ? 'success' : 'secondary'} onClick={() => setQ({ ...q, answer: v })}>{v ? 'True' : 'False'}</Button>
          ))}
        </div>
      )}
      {q.type === 'numeric' && (
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="block"><span className="label">Answer</span><input className="input mt-2" type="number" value={Number(q.answer)} onChange={(e) => setQ({ ...q, answer: Number(e.target.value) })} /></label>
          <label className="block"><span className="label">Tolerance (±)</span><input className="input mt-2" type="number" min={0} value={q.tolerance ?? 0} onChange={(e) => setQ({ ...q, tolerance: Number(e.target.value) })} /></label>
          <label className="block"><span className="label">Unit</span><input className="input mt-2" value={q.unit ?? ''} onChange={(e) => setQ({ ...q, unit: e.target.value })} /></label>
        </div>
      )}
      {q.type === 'text' && (
        <label className="block">
          <span className="label">Accepted answers (one per line)</span>
          <textarea className="input mt-2 min-h-20" value={(q.answer as string[]).join('\n')} onChange={(e) => setQ({ ...q, answer: e.target.value.split('\n') })} />
        </label>
      )}
      <label className="block">
        <span className="label">Explanation (shown after the reveal)</span>
        <input className="input mt-2" value={q.explanation ?? ''} onChange={(e) => setQ({ ...q, explanation: e.target.value })} maxLength={400} />
      </label>
      <label className="flex items-center gap-2">
        <input type="checkbox" checked={q.active} onChange={(e) => setQ({ ...q, active: e.target.checked })} className="size-4 accent-purple" /> Active
      </label>
      {error && <ErrorNote>{error}</ErrorNote>}
      <div className="flex justify-end">
        <Button onClick={save}>Save question</Button>
      </div>
    </div>
  );
}
