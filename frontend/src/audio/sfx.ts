/** Original synthesised sound effects. Short, recognisable and gentle on repeated play. */
import { env, lead, midiToFreq, noise, osc } from './synth';

export type SfxName =
  | 'click'
  | 'join'
  | 'roomCreated'
  | 'gameStart'
  | 'tick'
  | 'finalTick'
  | 'correct'
  | 'wrong'
  | 'submit'
  | 'eliminated'
  | 'drawDone'
  | 'guess'
  | 'timerEnd'
  | 'levelComplete'
  | 'score'
  | 'leaderboard'
  | 'winner'
  | 'gameEnd'
  | 'go'
  | 'falseStart'
  | 'explode'
  | 'fuse';

type Ctx = BaseAudioContext;
type Play = (ctx: Ctx, out: AudioNode, t: number) => void;

const blip = (ctx: Ctx, out: AudioNode, t: number, midi: number, dur: number, type: OscillatorType = 'triangle', vol = 0.25) =>
  osc(ctx, type, midiToFreq(midi), t, dur, env(ctx, out, t, vol, 0.003, dur));

const arpeggio = (ctx: Ctx, out: AudioNode, t: number, notes: number[], gap: number, type: OscillatorType = 'triangle', vol = 0.22) =>
  notes.forEach((n, i) => blip(ctx, out, t + i * gap, n, gap * 2.2, type, vol));

const sweep = (ctx: Ctx, out: AudioNode, t: number, from: number, to: number, dur: number, type: OscillatorType = 'sine', vol = 0.2) => {
  const o = osc(ctx, type, from, t, dur, env(ctx, out, t, vol, 0.01, dur));
  o.frequency.exponentialRampToValueAtTime(to, t + dur);
};

export const SFX: Record<SfxName, Play> = {
  click: (c, o, t) => blip(c, o, t, 84, 0.05, 'sine', 0.12),
  join: (c, o, t) => arpeggio(c, o, t, [72, 79, 84], 0.06, 'triangle', 0.2),
  roomCreated: (c, o, t) => arpeggio(c, o, t, [60, 64, 67, 72, 76], 0.07, 'triangle', 0.2),
  gameStart: (c, o, t) => {
    sweep(c, o, t, 220, 880, 0.35, 'sawtooth', 0.08);
    arpeggio(c, o, t + 0.3, [67, 72, 76, 79], 0.08, 'square', 0.1);
  },
  tick: (c, o, t) => blip(c, o, t, 96, 0.03, 'square', 0.06),
  finalTick: (c, o, t) => blip(c, o, t, 88, 0.12, 'square', 0.12),
  correct: (c, o, t) => {
    lead(c, o, t, 76, 0.1, 'bell', 1);
    lead(c, o, t + 0.09, 83, 0.25, 'bell', 1);
  },
  wrong: (c, o, t) => {
    blip(c, o, t, 52, 0.18, 'sawtooth', 0.1);
    blip(c, o, t + 0.16, 47, 0.3, 'sawtooth', 0.1);
  },
  submit: (c, o, t) => {
    blip(c, o, t, 79, 0.06, 'sine', 0.18);
    blip(c, o, t + 0.05, 86, 0.08, 'sine', 0.14);
  },
  eliminated: (c, o, t) => sweep(c, o, t, 600, 90, 0.6, 'square', 0.08),
  drawDone: (c, o, t) => arpeggio(c, o, t, [72, 76, 79, 84], 0.05, 'sine', 0.2),
  guess: (c, o, t) => blip(c, o, t, 77, 0.06, 'triangle', 0.1),
  timerEnd: (c, o, t) => {
    const hp = c.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.value = 900;
    hp.connect(env(c, o, t, 0.25, 0.005, 0.45));
    noise(c, t, 0.5, hp);
    blip(c, o, t, 57, 0.45, 'square', 0.08);
  },
  levelComplete: (c, o, t) => arpeggio(c, o, t, [67, 71, 74, 79, 83], 0.06, 'square', 0.09),
  score: (c, o, t) => {
    blip(c, o, t, 88, 0.05, 'square', 0.07);
    blip(c, o, t + 0.05, 93, 0.09, 'square', 0.07);
  },
  leaderboard: (c, o, t) => sweep(c, o, t, 400, 1200, 0.18, 'triangle', 0.1),
  winner: (c, o, t) => {
    arpeggio(c, o, t, [60, 64, 67, 72], 0.1, 'square', 0.1);
    [72, 76, 79, 84].forEach((n) => lead(c, o, t + 0.45, n, 0.9, 'bell', 0.8));
  },
  gameEnd: (c, o, t) => arpeggio(c, o, t, [79, 76, 72, 67], 0.09, 'triangle', 0.18),
  go: (c, o, t) => {
    blip(c, o, t, 84, 0.18, 'square', 0.14);
    blip(c, o, t, 91, 0.18, 'sine', 0.12);
  },
  falseStart: (c, o, t) => {
    blip(c, o, t, 45, 0.25, 'square', 0.12);
    blip(c, o, t + 0.04, 46, 0.25, 'square', 0.1);
  },
  /** Bomb Pass: a low rumbling blast. */
  explode: (c, o, t) => {
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1800, t);
    lp.frequency.exponentialRampToValueAtTime(120, t + 1.1);
    lp.connect(env(c, o, t, 0.5, 0.005, 1.2));
    noise(c, t, 1.2, lp);
    sweep(c, o, t, 180, 35, 0.9, 'sawtooth', 0.18);
  },
  /** Bomb Pass: short dry fuse tick. */
  fuse: (c, o, t) => blip(c, o, t, 100, 0.025, 'square', 0.05),
};
