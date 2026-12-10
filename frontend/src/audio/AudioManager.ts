/**
 * Shared audio manager (spec §11F).
 *  - One AudioContext, master/music/sfx buses, a compressor to keep levels safe.
 *  - Exactly one background track at a time, with crossfades between tracks.
 *  - Separate music/effects toggles and volumes, global mute, persisted per device + role.
 *  - Waits for a user gesture before starting (browser autoplay rules) and remembers what to play.
 *  - Optional locally hosted audio files override generated music/effects by key (see /api/audio/manifest).
 *  - Everything fails soft: if audio cannot start, gameplay is unaffected.
 */
import { KEYS, load, save } from '../services/storage';
import { SequencerTrack, buildSpec, type MusicMood, type MusicTheme } from './music';
import { SFX, type SfxName } from './sfx';

export interface AudioPrefs {
  muted: boolean;
  musicEnabled: boolean;
  sfxEnabled: boolean;
  musicVolume: number;
  sfxVolume: number;
}

export type AudioRole = 'host' | 'controller';

interface ActiveTrack {
  key: string;
  gain: GainNode;
  stop: () => void;
}

const DEFAULT_PREFS: Record<AudioRole, AudioPrefs> = {
  host: { muted: false, musicEnabled: true, sfxEnabled: true, musicVolume: 0.55, sfxVolume: 0.8 },
  controller: { muted: false, musicEnabled: false, sfxEnabled: true, musicVolume: 0, sfxVolume: 0.6 },
};

const FADE = 1.2;

export class AudioManager {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private musicBus!: GainNode;
  private sfxBus!: GainNode;
  private current: ActiveTrack | null = null;
  private wanted: { theme: MusicTheme; mood: MusicMood; variant: string } | null = null;
  private listeners = new Set<() => void>();
  private manifest: Record<string, string> = {};
  private sfxBuffers = new Map<string, AudioBuffer>();
  private lastSfx = new Map<SfxName, number>();
  prefs: AudioPrefs;
  unlocked = false;

  constructor(readonly role: AudioRole) {
    this.prefs = load(role === 'host' ? KEYS.audioHost : KEYS.audioController, DEFAULT_PREFS[role]);
    if (typeof window !== 'undefined') {
      const unlock = () => this.unlock();
      for (const ev of ['pointerdown', 'keydown', 'touchend']) window.addEventListener(ev, unlock, { passive: true });
      fetch('/api/audio/manifest')
        .then((r) => (r.ok ? r.json() : { tracks: {} }))
        .then((m) => (this.manifest = m.tracks ?? {}))
        .catch(() => {});
    }
  }

  // ---------------------------------------------------------------- state / prefs

  subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private emit() {
    for (const fn of this.listeners) fn();
  }

  setPrefs(patch: Partial<AudioPrefs>) {
    this.prefs = { ...this.prefs, ...patch };
    save(this.role === 'host' ? KEYS.audioHost : KEYS.audioController, this.prefs);
    this.applyGains();
    if (this.role === 'host') {
      if (!this.prefs.musicEnabled || this.prefs.muted) this.fadeOutCurrent(0.4);
      else if (this.wanted && !this.current) this.startWanted();
    }
    this.emit();
  }

  private applyGains() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(this.prefs.muted ? 0 : 1, t, 0.05);
    this.musicBus.gain.setTargetAtTime(this.prefs.musicEnabled ? this.prefs.musicVolume : 0, t, 0.05);
    this.sfxBus.gain.setTargetAtTime(this.prefs.sfxEnabled ? this.prefs.sfxVolume : 0, t, 0.05);
  }

  // ---------------------------------------------------------------- unlocking

  unlock() {
    try {
      if (!this.ctx) {
        const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!Ctor) return;
        this.ctx = new Ctor({ latencyHint: 'interactive' });
        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.value = -14;
        comp.ratio.value = 4;
        this.master = this.ctx.createGain();
        this.musicBus = this.ctx.createGain();
        this.sfxBus = this.ctx.createGain();
        this.musicBus.connect(this.master);
        this.sfxBus.connect(this.master);
        this.master.connect(comp);
        comp.connect(this.ctx.destination);
        this.applyGains();
      }
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      if (!this.unlocked) {
        this.unlocked = true;
        this.emit();
        if (this.wanted && !this.current) this.startWanted();
      }
    } catch {
      /* audio unavailable: stay silent */
    }
  }

  // ---------------------------------------------------------------- music

  /** Request a background track. Calling again with the same track is a no-op, so it never duplicates. */
  playMusic(theme: MusicTheme, mood: MusicMood, variant = 'main') {
    if (this.role !== 'host') return; // controllers never play the shared soundtrack
    this.wanted = { theme, mood, variant };
    if (this.current?.key === this.keyOf(this.wanted)) return;
    this.startWanted();
  }

  stopMusic() {
    this.wanted = null;
    this.fadeOutCurrent(FADE);
  }

  private keyOf(w: { theme: MusicTheme; mood: MusicMood; variant: string }) {
    return `${w.theme}.${w.mood}.${w.variant}`;
  }

  private startWanted() {
    const w = this.wanted;
    if (!w || !this.ctx || !this.unlocked || this.prefs.muted || !this.prefs.musicEnabled) return;
    const ctx = this.ctx;
    this.fadeOutCurrent(FADE);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(1, ctx.currentTime + FADE);
    gain.connect(this.musicBus);
    const key = this.keyOf(w);
    const fileUrl = this.manifest[`music.${w.theme}.${w.mood}`] ?? this.manifest[`music.${w.theme}`];
    let stop: () => void;
    if (fileUrl) {
      const el = new Audio(fileUrl);
      el.loop = true;
      el.crossOrigin = 'anonymous';
      const src = ctx.createMediaElementSource(el);
      src.connect(gain);
      el.play().catch(() => {});
      stop = () => {
        el.pause();
        src.disconnect();
      };
    } else {
      const track = new SequencerTrack(ctx, gain, buildSpec(w.theme, w.mood), key);
      track.start();
      stop = () => track.stop();
    }
    this.current = { key, gain, stop };
  }

  private fadeOutCurrent(seconds: number) {
    const cur = this.current;
    if (!cur || !this.ctx) {
      this.current = null;
      return;
    }
    this.current = null;
    const t = this.ctx.currentTime;
    cur.gain.gain.cancelScheduledValues(t);
    cur.gain.gain.setValueAtTime(Math.max(0.0001, cur.gain.gain.value), t);
    cur.gain.gain.linearRampToValueAtTime(0.0001, t + seconds);
    setTimeout(() => {
      cur.stop();
      cur.gain.disconnect();
    }, seconds * 1000 + 200);
  }

  // ---------------------------------------------------------------- effects

  sfx(name: SfxName) {
    if (!this.ctx || !this.unlocked || this.prefs.muted || !this.prefs.sfxEnabled) return;
    // Avoid machine-gun repeats of the same effect.
    const now = performance.now();
    if (now - (this.lastSfx.get(name) ?? 0) < 60) return;
    this.lastSfx.set(name, now);
    try {
      const custom = this.manifest[`sfx.${name}`];
      if (custom) return void this.playBuffer(custom);
      SFX[name](this.ctx, this.sfxBus, this.ctx.currentTime + 0.005);
    } catch {
      /* ignore */
    }
  }

  private async playBuffer(url: string) {
    if (!this.ctx) return;
    let buf = this.sfxBuffers.get(url);
    if (!buf) {
      const data = await (await fetch(url)).arrayBuffer();
      buf = await this.ctx.decodeAudioData(data);
      this.sfxBuffers.set(url, buf);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.connect(this.sfxBus);
    src.start();
  }

  /** Short vibration on phones, where supported (subtle local feedback). */
  vibrate(pattern: number | number[]) {
    if (this.role !== 'controller' || this.prefs.muted) return;
    try {
      navigator.vibrate?.(pattern);
    } catch {
      /* ignore */
    }
  }
}

let hostAudio: AudioManager | null = null;
let controllerAudio: AudioManager | null = null;

export function getAudio(role: AudioRole): AudioManager {
  if (role === 'host') return (hostAudio ??= new AudioManager('host'));
  return (controllerAudio ??= new AudioManager('controller'));
}
