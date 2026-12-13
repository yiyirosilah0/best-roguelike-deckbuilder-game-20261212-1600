// Synthesized sound for Emberfall: no audio files, everything is oscillators
// and filtered noise shaped in code. A low spire drone with ember crackle
// runs under the game; combat sounds are short and dry so they stack well.

let ctx = null;
let master = null;
let muted = false;
let droneNodes = null;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    startDrone();
  } catch { ctx = null; }
}

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.5;
}
export function isMuted() { return muted; }

function tone(freq, dur, { type = 'sine', gain = 0.2, slide = 0, delay = 0 } = {}) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}

function noise(dur, { gain = 0.2, freq = 1200, q = 0.8, delay = 0, type = 'bandpass' } = {}) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = type; filter.frequency.value = freq; filter.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
}

// The spire itself: two detuned low sines through a slow filter, plus random
// crackle ticks scheduled a few at a time so it never loops audibly.
function startDrone() {
  if (!ctx || droneNodes) return;
  const g = ctx.createGain();
  g.gain.value = 0.045;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = 320;
  const a = ctx.createOscillator(); a.type = 'sine'; a.frequency.value = 55;
  const b = ctx.createOscillator(); b.type = 'sine'; b.frequency.value = 82.4;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 90;
  lfo.connect(lfoGain).connect(filter.frequency);
  a.connect(filter); b.connect(filter);
  filter.connect(g).connect(master);
  a.start(); b.start(); lfo.start();
  droneNodes = { g };
  const crackle = () => {
    if (!ctx) return;
    if (!muted && Math.random() < 0.8) noise(0.03, { gain: 0.015 + Math.random() * 0.03, freq: 2400 + Math.random() * 2600, q: 6 });
    setTimeout(crackle, 180 + Math.random() * 900);
  };
  setTimeout(crackle, 600);
}

// Named effects the engine fires. Each is a tiny arrangement of tone/noise.
export const sfx = {
  draw() { noise(0.09, { gain: 0.05, freq: 3000, q: 1.2 }); },
  play() { noise(0.16, { gain: 0.09, freq: 900, q: 1 }); tone(520, 0.12, { type: 'triangle', gain: 0.05, slide: 240 }); },
  hit(big = false) {
    noise(0.14, { gain: big ? 0.3 : 0.18, freq: 500, q: 0.7 });
    tone(big ? 90 : 120, 0.18, { type: 'sine', gain: big ? 0.34 : 0.22, slide: -50 });
  },
  block() { tone(740, 0.1, { type: 'square', gain: 0.045 }); tone(1180, 0.14, { type: 'sine', gain: 0.06, delay: 0.02 }); },
  poison() { noise(0.3, { gain: 0.07, freq: 4200, q: 2, type: 'highpass' }); },
  buff() { tone(392, 0.16, { type: 'triangle', gain: 0.09 }); tone(587, 0.22, { type: 'triangle', gain: 0.09, delay: 0.09 }); },
  debuff() { tone(330, 0.2, { type: 'sawtooth', gain: 0.05, slide: -140 }); },
  coin() { tone(1318, 0.09, { type: 'sine', gain: 0.08 }); tone(1760, 0.16, { type: 'sine', gain: 0.08, delay: 0.06 }); },
  heal() { [523, 659, 784].forEach((f, i) => tone(f, 0.28, { type: 'sine', gain: 0.07, delay: i * 0.08 })); },
  hurt() { tone(160, 0.22, { type: 'sawtooth', gain: 0.12, slide: -70 }); noise(0.12, { gain: 0.1, freq: 700 }); },
  die() { tone(220, 0.5, { type: 'triangle', gain: 0.14, slide: -160 }); noise(0.4, { gain: 0.1, freq: 300, type: 'lowpass' }); },
  turn() { tone(440, 0.1, { type: 'triangle', gain: 0.06 }); },
  select() { tone(880, 0.05, { type: 'sine', gain: 0.04 }); },
  error() { tone(196, 0.14, { type: 'square', gain: 0.05 }); },
  potion() { noise(0.2, { gain: 0.06, freq: 1600, q: 3 }); tone(990, 0.18, { type: 'sine', gain: 0.06, slide: 300, delay: 0.05 }); },
  victory() { [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, 0.5, { type: 'triangle', gain: 0.1, delay: i * 0.13 })); },
  defeat() { [392, 370, 311, 233].forEach((f, i) => tone(f, 0.6, { type: 'triangle', gain: 0.1, delay: i * 0.2 })); },
};
