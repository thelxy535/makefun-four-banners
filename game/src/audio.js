// audio.js — all sound is synthesised with WebAudio: card snaps, strikes,
// spell chimes, hero hits and a quiet plucked-string duel loop. No audio files.

let ctx = null;
let master = null;
let muted = false;
let musicTimer = null;
let step = 0;

export function setMuted(value) { muted = value; if (master) master.gain.value = muted ? 0 : 0.9; }
export function isMuted() { return muted; }

function ensureContext() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.9;
  master.connect(ctx.destination);
  return ctx;
}

function tone(freq, dur, { type = 'sine', gain = 0.16, slide = 0, delay = 0 } = {}) {
  if (!ensureContext() || muted) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
  osc.connect(g).connect(master);
  osc.start(t); osc.stop(t + dur + 0.05);
}

function noise(dur, { gain = 0.14, freq = 1400, delay = 0 } = {}) {
  if (!ensureContext() || muted) return;
  const t = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buffer;
  const filter = ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = freq; filter.Q.value = 0.8;
  const g = ctx.createGain(); g.gain.value = gain;
  src.connect(filter).connect(g).connect(master);
  src.start(t);
}

export const sfx = {
  draw() { noise(0.16, { gain: 0.1, freq: 2400 }); tone(660, 0.12, { type: 'triangle', gain: 0.05 }); },
  play() { noise(0.1, { gain: 0.16, freq: 900 }); tone(196, 0.22, { type: 'triangle', gain: 0.14 }); tone(294, 0.26, { type: 'triangle', gain: 0.1, delay: 0.05 }); },
  spell() { [880, 1174, 1568].forEach((f, i) => tone(f, 0.34, { type: 'sine', gain: 0.1, delay: i * 0.07 })); },
  attack() { noise(0.2, { gain: 0.12, freq: 3000 }); tone(520, 0.18, { type: 'sawtooth', gain: 0.05, slide: -340 }); },
  hit() { tone(110, 0.28, { type: 'sine', gain: 0.24, slide: -55 }); noise(0.18, { gain: 0.16, freq: 500 }); },
  death() { tone(392, 0.5, { type: 'triangle', gain: 0.13, slide: -260 }); noise(0.4, { gain: 0.08, freq: 700 }); },
  heal() { [523, 659, 784].forEach((f, i) => tone(f, 0.4, { type: 'sine', gain: 0.09, delay: i * 0.09 })); },
  select() { tone(740, 0.08, { type: 'triangle', gain: 0.06 }); },
  denied() { tone(160, 0.18, { type: 'square', gain: 0.06 }); tone(140, 0.22, { type: 'square', gain: 0.06, delay: 0.1 }); },
  turn() { tone(440, 0.2, { type: 'triangle', gain: 0.1 }); tone(587, 0.3, { type: 'triangle', gain: 0.1, delay: 0.1 }); },
  win() { [523, 659, 784, 1046, 784, 1046].forEach((f, i) => tone(f, 0.55, { type: 'triangle', gain: 0.14, delay: i * 0.14 })); },
  loss() { [392, 349, 311, 233].forEach((f, i) => tone(f, 0.7, { type: 'triangle', gain: 0.13, delay: i * 0.22 })); },
};

// A slow dorian pluck loop under the duel; starts on the first user gesture.
const SCALE = [220, 261.6, 293.7, 329.6, 392, 440, 523.3, 587.3];
const PATTERN = [0, 2, 4, 3, 5, 4, 2, 1, 0, 2, 4, 6, 5, 4, 3, 2];
export function startMusic() {
  if (!ensureContext() || musicTimer) return;
  musicTimer = setInterval(() => {
    if (muted) return;
    const note = SCALE[PATTERN[step % PATTERN.length]];
    tone(note, 0.9, { type: 'triangle', gain: 0.045 });
    if (step % 8 === 0) tone(110, 1.8, { type: 'sine', gain: 0.07 });
    if (step % 16 === 8) tone(164.8, 1.8, { type: 'sine', gain: 0.05 });
    step++;
  }, 430);
}
