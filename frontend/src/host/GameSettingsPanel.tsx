import { Check } from 'lucide-react';
import { parseMulti, type GameSettings, type SettingField } from '@dts/shared';

/** Renders only the settings the selected game declares (spec §10). */
export function GameSettingsPanel({ fields, values, onChange }: { fields: SettingField[]; values: GameSettings; onChange: (next: GameSettings) => void }) {
  const visible = fields.filter((f) => !(f.type === 'select' && f.options.length < 2));
  if (visible.length === 0) return null;
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {visible.map((f) => (
        f.type === 'multi' ? (
          <MultiField key={f.key} field={f} value={String(values[f.key] ?? f.default)} onChange={(v) => onChange({ ...values, [f.key]: v })} />
        ) : (
        <label key={f.key} className="block">
          <span className="label">{f.label}</span>
          {f.type === 'number' && (
            <div className="mt-2 flex items-center gap-3">
              <input
                type="range"
                min={f.min}
                max={f.max}
                step={f.step ?? 1}
                value={Number(values[f.key] ?? f.default)}
                onChange={(e) => onChange({ ...values, [f.key]: Number(e.target.value) })}
                className="flex-1 accent-purple"
              />
              <span className="w-16 text-right font-display text-lg font-bold tabular-nums">
                {String(values[f.key] ?? f.default)}
                {f.unit && <span className="text-sm text-muted"> {f.unit}</span>}
              </span>
            </div>
          )}
          {f.type === 'select' && (
            <select className="input mt-2 py-2.5" value={String(values[f.key] ?? f.default)} onChange={(e) => onChange({ ...values, [f.key]: e.target.value })}>
              {f.options.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          )}
          {f.type === 'toggle' && (
            <div className="mt-2 flex items-center gap-3">
              <button
                type="button"
                role="switch"
                aria-checked={Boolean(values[f.key] ?? f.default)}
                onClick={() => onChange({ ...values, [f.key]: !(values[f.key] ?? f.default) })}
                className={`relative h-7 w-12 rounded-full transition ${values[f.key] ?? f.default ? 'bg-purple' : 'bg-white/15'}`}
              >
                <span className={`absolute top-1 size-5 rounded-full bg-white transition-all ${values[f.key] ?? f.default ? 'left-6' : 'left-1'}`} />
              </button>
              {f.help && <span className="text-sm text-muted">{f.help}</span>}
            </div>
          )}
        </label>
        )
      ))}
    </div>
  );
}

type MultiFieldDef = Extract<SettingField, { type: 'multi' }>;

/** Tick several options (e.g. which games go into Mixed Mode). Always keeps at least `min` picked. */
function MultiField({ field, value, onChange }: { field: MultiFieldDef; value: string; onChange: (v: string) => void }) {
  const picked = new Set(parseMulti(value));
  const min = field.min ?? 1;
  const toggle = (v: string) => {
    const next = new Set(picked);
    if (next.has(v)) {
      if (next.size <= min) return;
      next.delete(v);
    } else next.add(v);
    // Keep the catalogue order so the stored value is stable.
    onChange(field.options.map((o) => o.value).filter((x) => next.has(x)).join(','));
  };
  const all = field.options.map((o) => o.value).join(',');
  return (
    <div className="sm:col-span-2" data-testid={`multi-${field.key}`}>
      <div className="flex items-center justify-between gap-3">
        <span className="label">{field.label} ({picked.size})</span>
        <span className="flex gap-3 text-sm">
          <button type="button" className="text-cyan hover:underline" onClick={() => onChange(all)}>All</button>
          <button type="button" className="text-muted hover:underline" onClick={() => onChange(field.default)}>Default</button>
        </span>
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        {field.options.map((o) => {
          const on = picked.has(o.value);
          return (
            <button
              key={o.value}
              type="button"
              aria-pressed={on}
              onClick={() => toggle(o.value)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold transition ${on ? 'bg-purple/25 text-ink ring-1 ring-purple' : 'bg-white/5 text-muted hover:text-ink'}`}
              data-testid={`multi-opt-${o.value}`}
            >
              {on && <Check className="size-4 text-violet" />}
              {o.label}
              {o.hint && <span className="text-xs font-normal text-muted">· {o.hint}</span>}
            </button>
          );
        })}
      </div>
      {field.help && <p className="mt-2 text-sm text-muted">{field.help}</p>}
    </div>
  );
}
