import { Music, Volume2, VolumeX, Waves } from 'lucide-react';
import { useState } from 'react';
import { useAudio } from '../audio/useAudio';
import type { AudioRole } from '../audio/AudioManager';
import { Modal } from './Modal';

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative h-7 w-12 shrink-0 rounded-full transition ${checked ? 'bg-purple' : 'bg-white/15'}`}
    >
      <span className={`absolute top-1 size-5 rounded-full bg-white shadow transition-all ${checked ? 'left-6' : 'left-1'}`} />
    </button>
  );
}

export function SoundPanel({ role }: { role: AudioRole }) {
  const audio = useAudio(role);
  const p = audio.prefs;
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-4 rounded-2xl bg-bg-2 p-4">
        <div className="flex items-center gap-3">
          {p.muted ? <VolumeX className="size-5 text-error" /> : <Volume2 className="size-5 text-cyan" />}
          <div>
            <div className="font-semibold">Mute everything</div>
            <div className="text-sm text-muted">Silences music and effects on this device.</div>
          </div>
        </div>
        <Toggle label="Mute all" checked={p.muted} onChange={(v) => audio.setPrefs({ muted: v })} />
      </div>
      {role === 'host' && (
        <div className="space-y-3 rounded-2xl bg-bg-2 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Music className="size-5 text-violet" />
              <div className="font-semibold">Background music</div>
            </div>
            <Toggle label="Background music" checked={p.musicEnabled} onChange={(v) => audio.setPrefs({ musicEnabled: v })} />
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={p.musicVolume}
            disabled={!p.musicEnabled}
            onChange={(e) => audio.setPrefs({ musicVolume: Number(e.target.value) })}
            className="w-full accent-purple"
            aria-label="Music volume"
          />
        </div>
      )}
      <div className="space-y-3 rounded-2xl bg-bg-2 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Waves className="size-5 text-pink" />
            <div className="font-semibold">Sound effects</div>
          </div>
          <Toggle label="Sound effects" checked={p.sfxEnabled} onChange={(v) => audio.setPrefs({ sfxEnabled: v })} />
        </div>
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={p.sfxVolume}
          disabled={!p.sfxEnabled}
          onChange={(e) => {
            audio.setPrefs({ sfxVolume: Number(e.target.value) });
            audio.sfx('score');
          }}
          className="w-full accent-pink"
          aria-label="Effects volume"
        />
      </div>
      <p className="text-xs text-muted">
        All music and sound effects are original, generated live in your browser for DuaTigaSepuluh. {role === 'controller' ? 'Phones only play short feedback sounds; the soundtrack plays on the big screen.' : 'The big screen plays the shared soundtrack. Phones have their own effect settings.'}
      </p>
    </div>
  );
}

export function SoundButton({ role, className = '' }: { role: AudioRole; className?: string }) {
  const audio = useAudio(role);
  const [open, setOpen] = useState(false);
  const off = audio.prefs.muted || (!audio.prefs.musicEnabled && !audio.prefs.sfxEnabled);
  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className={`inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-muted transition hover:bg-white/5 hover:text-ink ${className}`}
        aria-label="Sound settings"
      >
        {off ? <VolumeX className="size-5" /> : <Volume2 className="size-5" />}
        <span className="hidden sm:inline">Sound</span>
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="Sound settings">
        <SoundPanel role={role} />
      </Modal>
    </>
  );
}

/** Small hint shown on the host until the browser allows audio. */
export function AudioUnlockHint() {
  const audio = useAudio('host');
  if (audio.unlocked || audio.prefs.muted) return null;
  return (
    <button onClick={() => audio.unlock()} className="fixed bottom-4 left-4 z-40 chip bg-elevated/90 text-muted shadow-lg backdrop-blur hover:text-ink">
      <VolumeX className="size-4" /> Click anywhere to enable sound
    </button>
  );
}
