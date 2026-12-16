/**
 * Sons synthétisés avec la Web Audio API : aucun fichier à charger.
 * Le contexte audio ne démarre qu'après un geste de l'utilisateur (règle des navigateurs).
 */

let enabled = true;
let ctx: AudioContext | null = null;
let master: GainNode;
let noiseBuf: AudioBuffer;

export const setSoundEnabled = (on: boolean) => {
  enabled = on;
};

/** À appeler dans un gestionnaire de clic pour déverrouiller l'audio. */
export function unlockAudio(): AudioContext | null {
  if (!enabled) return null;
  try {
    if (!ctx) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      const comp = ctx.createDynamicsCompressor();
      comp.connect(ctx.destination);
      master = ctx.createGain();
      master.gain.value = 0.75;
      master.connect(comp);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function envelope(g: GainNode, t: number, attack: number, peak: number, decay: number) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
}

function tone(type: OscillatorType, f0: number, f1: number, dur: number, peak: number, delay = 0, attack = 0.005) {
  const c = unlockAudio();
  if (!c) return;
  const t = c.currentTime + delay;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + attack + dur);
  envelope(g, t, attack, peak, dur);
  o.connect(g);
  g.connect(master);
  o.start(t);
  o.stop(t + attack + dur + 0.05);
}

function hiss(dur: number, peak: number, type: BiquadFilterType, f0: number, f1: number, delay = 0, attack = 0.005, q = 1) {
  const c = unlockAudio();
  if (!c) return;
  const t = c.currentTime + delay;
  const src = c.createBufferSource();
  const f = c.createBiquadFilter();
  const g = c.createGain();
  src.buffer = noiseBuf;
  f.type = type;
  f.Q.value = q;
  f.frequency.setValueAtTime(f0, t);
  f.frequency.exponentialRampToValueAtTime(f1, t + attack + dur);
  envelope(g, t, attack, peak, dur);
  src.connect(f);
  f.connect(g);
  g.connect(master);
  src.start(t, Math.random() * 1.5);
  src.stop(t + attack + dur + 0.05);
}

export const snd = {
  hit: () => {
    tone('triangle', 1500, 650, 0.07, 0.22);
    hiss(0.05, 0.28, 'highpass', 3500, 3500);
  },
  dbl: () => {
    tone('triangle', 1800, 900, 0.09, 0.25);
    tone('sine', 2400, 2400, 0.25, 0.08, 0.04);
    hiss(0.08, 0.3, 'highpass', 3000, 3000);
  },
  miss: () => {
    tone('sine', 200, 80, 0.16, 0.3);
    hiss(0.06, 0.12, 'lowpass', 600, 200);
  },
  thud: (d = 0) => {
    tone('sine', 170, 45, 0.2, 0.55, d);
    hiss(0.09, 0.25, 'lowpass', 900, 200, d);
  },
  whoosh: (d = 0) => hiss(0.42, 0.4, 'bandpass', 260, 4200, d, 0.14, 1.3),
  boom: (d = 0) => {
    tone('sine', 120, 28, 1, 1, d);
    hiss(1.2, 0.75, 'lowpass', 2400, 110, d);
    tone('square', 60, 30, 0.35, 0.14, d);
  },
  riser: (d = 0) => {
    tone('sawtooth', 160, 1500, 0.38, 0.1, d, 0.32);
    hiss(0.38, 0.16, 'bandpass', 400, 7000, d, 0.32, 2);
  },
  shimmer: (d = 0) => [1047, 1319, 1568, 2093, 2637].forEach((f, i) => tone('triangle', f, f, 0.55, 0.11, d + i * 0.05)),
  zap: (d = 0) => {
    tone('sawtooth', 1700, 220, 0.26, 0.11, d);
    hiss(0.2, 0.1, 'highpass', 5000, 2000, d);
  },
  glitch: (d = 0) => {
    for (let i = 0; i < 7; i++) tone('square', 180 + Math.random() * 900, 90 + Math.random() * 300, 0.04, 0.07, d + i * 0.035);
  },
  pop: (d = 0) => {
    hiss(0.55, 0.5, 'lowpass', 3200, 180, d);
    tone('sine', 95, 38, 0.32, 0.45, d);
  },
  crackle: (d = 0, n = 14) => {
    for (let i = 0; i < n; i++) hiss(0.03, 0.14, 'highpass', 4500, 4500, d + 0.05 + Math.random() * 0.7);
  },
  applause: (d = 0, dur = 2) => {
    for (let i = 0; i < 80; i++) hiss(0.045, 0.1 + Math.random() * 0.1, 'bandpass', 1400 + Math.random() * 1800, 1100, d + Math.random() * dur, 0.002, 0.8);
  },
  fanfare: (d = 0) =>
    [[523, 659, 784], [587, 740, 880], [659, 831, 988], [784, 988, 1175, 1568]].forEach((chord, i) =>
      chord.forEach((f) => tone('sawtooth', f, f, i === 3 ? 1.2 : 0.2, 0.05, d + i * 0.17, 0.01)),
    ),
  power: (d = 0) => {
    tone('square', 220, 880, 0.22, 0.06, d);
    tone('triangle', 440, 1760, 0.22, 0.06, d + 0.05);
  },
};
