/**
 * Tiny Web Audio instrument kit used to perform DuaTigaSepuluh's original, procedurally generated soundtrack and
 * sound effects. Nothing here samples or imitates existing recordings: every sound is synthesised from oscillators
 * and noise at runtime.
 */

export const midiToFreq = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

let noiseCache: WeakMap<BaseAudioContext, AudioBuffer> = new WeakMap();

export function noiseBuffer(ctx: BaseAudioContext): AudioBuffer {
  let buf = noiseCache.get(ctx);
  if (!buf) {
    buf = ctx.createBuffer(1, ctx.sampleRate * 1, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    noiseCache.set(ctx, buf);
  }
  return buf;
}

export function resetNoiseCache() {
  noiseCache = new WeakMap();
}

function env(ctx: BaseAudioContext, dest: AudioNode, t: number, peak: number, attack: number, decay: number, sustain = 0, hold = 0): GainNode {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(peak, t + attack);
  if (sustain > 0) {
    g.gain.exponentialRampToValueAtTime(Math.max(0.0001, peak * sustain), t + attack + decay);
    g.gain.setValueAtTime(Math.max(0.0001, peak * sustain), t + attack + decay + hold);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay + hold + 0.12);
  } else {
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  }
  g.connect(dest);
  return g;
}

function osc(ctx: BaseAudioContext, type: OscillatorType, freq: number, t: number, dur: number, dest: AudioNode, detune = 0): OscillatorNode {
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  o.detune.value = detune;
  o.connect(dest);
  o.start(t);
  o.stop(t + dur + 0.05);
  return o;
}

function noise(ctx: BaseAudioContext, t: number, dur: number, dest: AudioNode): AudioBufferSourceNode {
  const s = ctx.createBufferSource();
  s.buffer = noiseBuffer(ctx);
  s.connect(dest);
  s.start(t, Math.random() * 0.5);
  s.stop(t + dur + 0.05);
  return s;
}

// ------------------------------------------------------------------ drums

export function kick(ctx: BaseAudioContext, dest: AudioNode, t: number, vel = 1) {
  const g = env(ctx, dest, t, 0.9 * vel, 0.002, 0.32);
  const o = osc(ctx, 'sine', 150, t, 0.35, g);
  o.frequency.exponentialRampToValueAtTime(48, t + 0.12);
}

export function snare(ctx: BaseAudioContext, dest: AudioNode, t: number, vel = 1) {
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 1400;
  hp.connect(env(ctx, dest, t, 0.42 * vel, 0.001, 0.17));
  noise(ctx, t, 0.2, hp);
  osc(ctx, 'triangle', 200, t, 0.1, env(ctx, dest, t, 0.25 * vel, 0.001, 0.08));
}

export function clap(ctx: BaseAudioContext, dest: AudioNode, t: number, vel = 1) {
  for (const off of [0, 0.012, 0.024]) {
    const b = ctx.createBiquadFilter();
    b.type = 'bandpass';
    b.frequency.value = 1600;
    b.connect(env(ctx, dest, t + off, 0.35 * vel, 0.001, off === 0.024 ? 0.16 : 0.02));
    noise(ctx, t + off, 0.18, b);
  }
}

export function hat(ctx: BaseAudioContext, dest: AudioNode, t: number, vel = 1, open = false) {
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 7500;
  hp.connect(env(ctx, dest, t, 0.13 * vel, 0.001, open ? 0.22 : 0.045));
  noise(ctx, t, open ? 0.25 : 0.06, hp);
}

export function shaker(ctx: BaseAudioContext, dest: AudioNode, t: number, vel = 1) {
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = 5200;
  bp.Q.value = 2;
  bp.connect(env(ctx, dest, t, 0.08 * vel, 0.01, 0.06));
  noise(ctx, t, 0.08, bp);
}

// ------------------------------------------------------------------ pitched voices

export type Voice = 'pluck' | 'chip' | 'saw' | 'bell' | 'soft';

export function bass(ctx: BaseAudioContext, dest: AudioNode, t: number, midi: number, dur: number, wave: OscillatorType = 'sawtooth', cutoff = 700, vel = 1) {
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.Q.value = 5;
  lp.frequency.setValueAtTime(cutoff * 2.2, t);
  lp.frequency.exponentialRampToValueAtTime(cutoff, t + 0.12);
  lp.connect(env(ctx, dest, t, 0.32 * vel, 0.006, 0.12, 0.65, Math.max(0, dur - 0.14)));
  osc(ctx, wave, midiToFreq(midi), t, dur + 0.15, lp);
  osc(ctx, 'sine', midiToFreq(midi - 12), t, dur + 0.15, env(ctx, dest, t, 0.22 * vel, 0.006, 0.1, 0.8, Math.max(0, dur - 0.1)));
}

export function lead(ctx: BaseAudioContext, dest: AudioNode, t: number, midi: number, dur: number, voice: Voice, vel = 1) {
  const f = midiToFreq(midi);
  switch (voice) {
    case 'pluck': {
      // Mallet-like: sine body plus a quickly fading bright overtone.
      osc(ctx, 'sine', f, t, 0.6, env(ctx, dest, t, 0.28 * vel, 0.003, 0.45));
      osc(ctx, 'triangle', f * 4, t, 0.12, env(ctx, dest, t, 0.06 * vel, 0.001, 0.06));
      break;
    }
    case 'chip': {
      const g = env(ctx, dest, t, 0.1 * vel, 0.002, 0.05, 0.7, Math.max(0, dur - 0.08));
      const o = osc(ctx, 'square', f, t, dur + 0.12, g);
      o.frequency.setValueAtTime(f, t);
      break;
    }
    case 'saw': {
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(3200, t);
      lp.frequency.exponentialRampToValueAtTime(1100, t + 0.25);
      lp.connect(env(ctx, dest, t, 0.12 * vel, 0.008, 0.18, 0.5, Math.max(0, dur - 0.2)));
      osc(ctx, 'sawtooth', f, t, dur + 0.15, lp, -6);
      osc(ctx, 'sawtooth', f, t, dur + 0.15, lp, 6);
      break;
    }
    case 'bell': {
      osc(ctx, 'sine', f, t, 1.2, env(ctx, dest, t, 0.2 * vel, 0.002, 1.0));
      osc(ctx, 'sine', f * 2.76, t, 0.5, env(ctx, dest, t, 0.07 * vel, 0.002, 0.35));
      osc(ctx, 'sine', f * 5.4, t, 0.2, env(ctx, dest, t, 0.03 * vel, 0.001, 0.12));
      break;
    }
    case 'soft': {
      osc(ctx, 'triangle', f, t, dur + 0.2, env(ctx, dest, t, 0.16 * vel, 0.02, 0.2, 0.6, Math.max(0, dur - 0.22)));
      break;
    }
  }
}

export function pad(ctx: BaseAudioContext, dest: AudioNode, t: number, notes: number[], dur: number, vel = 1) {
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 1000;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(0.05 * vel, t + Math.min(0.5, dur / 3));
  g.gain.setValueAtTime(0.05 * vel, t + dur - 0.3);
  g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.2);
  lp.connect(g);
  g.connect(dest);
  for (const n of notes) {
    osc(ctx, 'sawtooth', midiToFreq(n), t, dur + 0.25, lp, -8);
    osc(ctx, 'sawtooth', midiToFreq(n), t, dur + 0.25, lp, 8);
  }
}

export { env, osc, noise };
