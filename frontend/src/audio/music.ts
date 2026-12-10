/**
 * DuaTigaSepuluh procedural soundtrack.
 *
 * Every theme is ORIGINAL: melodies are generated at runtime from a seed (theme + mood + game) over simple
 * chord progressions, then performed with the synth kit in ./synth.ts. Each game gets its own melodic variation,
 * and each mood (lobby, active, reveal, leaderboard, winner) changes tempo, density and instrumentation.
 */
import { bass, clap, hat, kick, lead, pad, shaker, snare, type Voice } from './synth';

export type MusicTheme = 'platform' | 'knowledge' | 'creative' | 'arcade';
export type MusicMood = 'lobby' | 'active' | 'reveal' | 'leaderboard' | 'winner';

type Quality = 'maj' | 'min' | 'dom' | 'sus';
const CHORD: Record<Quality, number[]> = { maj: [0, 4, 7], min: [0, 3, 7], dom: [0, 4, 7, 10], sus: [0, 5, 7] };
const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const MINOR = [0, 2, 3, 5, 7, 8, 10];

interface MusicSpec {
  bpm: number;
  swing: number;
  key: number;
  scale: number[];
  progression: [number, Quality][];
  kick: string;
  snare: string;
  hat: string;
  /** Optional extra percussion line: c = clap, s = shaker. */
  perc?: string;
  /** Digits = chord tone index, o = root an octave up, . = rest. */
  bassLine: string;
  bassWave: OscillatorType;
  bassCutoff: number;
  leadVoice: Voice;
  leadOctave: number;
  leadDensity: number;
  arp?: { voice: Voice; octave: number; every: 1 | 2 };
  padOn: boolean;
  gain: number;
}

const base = {
  platform: {
    bpm: 112, swing: 0.14, key: 48, scale: MAJOR,
    progression: [[0, 'maj'], [9, 'min'], [5, 'maj'], [7, 'dom']] as [number, Quality][],
    kick: 'x...x...x...x...', snare: '....x.......x...', hat: '..x...x...x...x.', perc: '...s...s...s.s.s',
    bassLine: '0..0..o.0..2.1..', bassWave: 'square' as OscillatorType, bassCutoff: 600,
    leadVoice: 'pluck' as Voice, leadOctave: 2, leadDensity: 0.45, padOn: true, gain: 0.9,
  },
  knowledge: {
    bpm: 108, swing: 0, key: 45, scale: MINOR,
    progression: [[0, 'min'], [8, 'maj'], [3, 'maj'], [10, 'maj']] as [number, Quality][],
    kick: 'x.......x.......', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.',
    bassLine: '0.0.0.0.0.0.0.0.', bassWave: 'sawtooth' as OscillatorType, bassCutoff: 500,
    leadVoice: 'saw' as Voice, leadOctave: 2, leadDensity: 0.3, arp: { voice: 'bell' as Voice, octave: 2, every: 2 as 1 | 2 }, padOn: true, gain: 0.85,
  },
  creative: {
    bpm: 104, swing: 0.2, key: 41, scale: MAJOR,
    progression: [[0, 'maj'], [4, 'min'], [5, 'maj'], [7, 'dom']] as [number, Quality][],
    kick: 'x.....x...x.....', snare: '....x.......x...', hat: '', perc: 's.ss.s.ss.s.ss.s',
    bassLine: '0..o0..o0..o2.1.', bassWave: 'triangle' as OscillatorType, bassCutoff: 900,
    leadVoice: 'pluck' as Voice, leadOctave: 3, leadDensity: 0.5, padOn: false, gain: 0.95,
  },
  arcade: {
    bpm: 140, swing: 0, key: 40, scale: MINOR,
    progression: [[0, 'min'], [8, 'maj'], [10, 'maj'], [7, 'min']] as [number, Quality][],
    kick: 'x...x...x...x.x.', snare: '....x.......x...', hat: 'x.xxx.xxx.xxx.xx',
    bassLine: '0o0o0o0o0o0o2o1o', bassWave: 'square' as OscillatorType, bassCutoff: 800,
    leadVoice: 'chip' as Voice, leadOctave: 3, leadDensity: 0.55, arp: { voice: 'chip' as Voice, octave: 3, every: 1 as 1 | 2 }, padOn: false, gain: 0.8,
  },
} satisfies Record<MusicTheme, MusicSpec>;

/** Mood modifiers: the same theme becomes calmer, tenser or more celebratory. */
export function buildSpec(theme: MusicTheme, mood: MusicMood): MusicSpec {
  const b: MusicSpec = { ...base[theme] };
  switch (mood) {
    case 'lobby':
      return { ...b, bpm: b.bpm - 6, leadDensity: b.leadDensity * 0.7, arp: undefined };
    case 'active':
      return {
        ...b,
        bpm: b.bpm + (theme === 'creative' ? 4 : 12),
        hat: theme === 'creative' ? 'x.x.x.x.x.x.x.x.' : 'xxxxxxxxxxxxxxxx',
        kick: theme === 'knowledge' ? 'x...x...x...x...' : b.kick,
        leadDensity: theme === 'knowledge' ? 0.18 : b.leadDensity,
        arp: b.arp ?? { voice: theme === 'creative' ? 'pluck' : 'soft', octave: 2, every: 2 },
      };
    case 'reveal':
      return { ...b, bpm: b.bpm - 20, kick: 'x...............', snare: '', hat: '', perc: undefined, bassLine: '0.......0.......', leadDensity: 0.15, leadVoice: 'bell', arp: undefined, padOn: true };
    case 'leaderboard':
      return { ...b, scale: MAJOR, progression: [[0, 'maj'], [5, 'maj'], [9, 'min'], [7, 'maj']], bpm: b.bpm + 4, leadDensity: 0.4 };
    case 'winner':
      return {
        ...b,
        scale: MAJOR,
        progression: [[0, 'maj'], [5, 'maj'], [7, 'maj'], [0, 'maj']],
        bpm: 124,
        kick: 'x...x...x...x...',
        snare: '....x.......x...',
        perc: 'c.......c...c...',
        leadVoice: theme === 'arcade' ? 'chip' : 'bell',
        leadDensity: 0.6,
        padOn: true,
      };
  }
}

// ------------------------------------------------------------------ deterministic melody generation

function rng(seedStr: string) {
  let h = 1779033703 ^ seedStr.length;
  for (let i = 0; i < seedStr.length; i++) {
    h = Math.imul(h ^ seedStr.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface NoteEvent {
  step: number; // 0..63 within the 4-bar loop
  len: number; // in steps
  midi: number;
}

/** A 2-bar motif repeated over 4 bars, re-harmonised to each chord so it stays catchy and in key. */
function generateMelody(spec: MusicSpec, seed: string): NoteEvent[] {
  const rand = rng(seed);
  const onsets: number[] = [];
  for (let s = 0; s < 32; s++) {
    const strong = s % 4 === 0 ? 1.6 : s % 2 === 0 ? 1 : 0.55;
    if (rand() < spec.leadDensity * strong) onsets.push(s);
  }
  if (onsets.length === 0) onsets.push(0, 8, 16, 24);
  const contour = onsets.map(() => Math.floor(rand() * 5) - 2); // scale-step movement
  const scaleNotes: number[] = [];
  for (let o = 0; o < 4; o++) for (const d of spec.scale) scaleNotes.push(spec.key + 12 * (spec.leadOctave - 1) + 12 + o * 12 + d);
  const events: NoteEvent[] = [];
  for (let half = 0; half < 2; half++) {
    let idx = 7 + Math.floor(rand() * 3);
    onsets.forEach((s, i) => {
      const step = s + half * 32;
      const bar = Math.floor(step / 16);
      const [root, q] = spec.progression[bar % spec.progression.length];
      idx = Math.min(scaleNotes.length - 1, Math.max(0, idx + contour[i] + (half === 1 && i === onsets.length - 1 ? -1 : 0)));
      let midi = scaleNotes[idx];
      // On strong beats snap to the nearest chord tone.
      if (s % 4 === 0) {
        const chordPcs = CHORD[q].map((c) => (spec.key + root + c) % 12);
        let best = midi;
        let bestDist = 99;
        for (const cand of scaleNotes) {
          if (!chordPcs.includes(cand % 12)) continue;
          const d = Math.abs(cand - midi);
          if (d < bestDist) {
            bestDist = d;
            best = cand;
          }
        }
        midi = best;
        idx = scaleNotes.indexOf(best);
      }
      const next = onsets[i + 1] ?? 32;
      events.push({ step, len: Math.max(1, Math.min(4, next - s)), midi });
    });
  }
  return events;
}

// ------------------------------------------------------------------ sequencer

const STEPS = 64; // 4 bars of 16th notes

export class SequencerTrack {
  private timer: ReturnType<typeof setInterval> | null = null;
  private step = 0;
  private nextTime = 0;
  private melody: NoteEvent[];
  private readonly stepDur: number;

  private readonly out: GainNode;

  constructor(private readonly ctx: BaseAudioContext, dest: AudioNode, private readonly spec: MusicSpec, seed: string) {
    this.melody = generateMelody(spec, seed);
    this.stepDur = 60 / spec.bpm / 4;
    // Per-theme trim keeps every track at a similar, headroom-safe loudness.
    this.out = ctx.createGain();
    this.out.gain.value = spec.gain * 0.55;
    this.out.connect(dest);
  }

  start(): void {
    this.step = 0;
    this.nextTime = this.ctx.currentTime + 0.08;
    this.timer = setInterval(() => this.tick(), 25);
    this.tick();
  }

  stop(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  private tick(): void {
    // Look further ahead when the tab is hidden because timers are throttled there.
    const ahead = document.hidden ? 1.2 : 0.15;
    while (this.nextTime < this.ctx.currentTime + ahead) {
      const swing = this.step % 2 === 1 ? this.spec.swing * this.stepDur : 0;
      this.schedule(this.step, this.nextTime + swing);
      this.nextTime += this.stepDur;
      this.step = (this.step + 1) % STEPS;
    }
  }

  /** Schedule one 16th-note step at audio time t (public for offline rendering tests). */
  schedule(step: number, t: number): void {
    const { ctx, out, spec } = this;
    const s16 = step % 16;
    const bar = Math.floor(step / 16);
    const [root, q] = spec.progression[bar % spec.progression.length];
    const chord = CHORD[q].map((c) => spec.key + root + c);
    const hit = (pattern: string | undefined) => (pattern ? pattern[s16] : '.');

    if (hit(spec.kick) === 'x') kick(ctx, out, t, s16 === 0 ? 1 : 0.85);
    if (hit(spec.snare) === 'x') snare(ctx, out, t, 0.8);
    const h = hit(spec.hat);
    if (h === 'x') hat(ctx, out, t, s16 % 4 === 2 ? 1 : 0.6, s16 === 14 && spec.bpm < 130);
    const p = hit(spec.perc);
    if (p === 's') shaker(ctx, out, t);
    if (p === 'c') clap(ctx, out, t, 0.7);

    const b = spec.bassLine[s16];
    if (b && b !== '.') {
      const midi = b === 'o' ? chord[0] + 12 : chord[Number(b) % chord.length];
      let len = 1;
      while (len < 4 && spec.bassLine[(s16 + len) % 16] === '.') len++;
      bass(ctx, out, t, midi, len * this.stepDur * 0.9, spec.bassWave, spec.bassCutoff);
    }

    if (spec.padOn && s16 === 0) pad(ctx, out, t, chord.map((n) => n + 12), this.stepDur * 16);

    if (spec.arp && s16 % (spec.arp.every * 2) === 0) {
      const tones = [...chord, chord[0] + 12];
      const n = tones[(s16 / (spec.arp.every * 2)) % tones.length] + 12 * spec.arp.octave;
      lead(ctx, out, t, n, this.stepDur * spec.arp.every * 1.6, spec.arp.voice, 0.45);
    }

    for (const ev of this.melody) if (ev.step === step) lead(ctx, out, t, ev.midi, ev.len * this.stepDur * 0.92, spec.leadVoice, 0.9);
  }
}
