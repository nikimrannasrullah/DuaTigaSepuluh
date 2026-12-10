import type { GameSettings, SettingField } from '@dts/shared';

/** Renders only the settings the selected game declares (spec §10). */
export function GameSettingsPanel({ fields, values, onChange }: { fields: SettingField[]; values: GameSettings; onChange: (next: GameSettings) => void }) {
  const visible = fields.filter((f) => !(f.type === 'select' && f.options.length < 2));
  if (visible.length === 0) return null;
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {visible.map((f) => (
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
      ))}
    </div>
  );
}
