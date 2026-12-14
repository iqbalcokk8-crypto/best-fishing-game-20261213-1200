// Procedural WebAudio: no files, no network. Every sound is a few oscillators
// or filtered noise shaped by an envelope — cast whoosh, splash, bite plip,
// reel clicks, the catch arpeggio, and a soft wave wash under it all.

let ctx = null;
let muted = false;
let waveGain = null;

export function unlockAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    startWaves();
  } catch { ctx = null; }
}

export function toggleMute() { muted = !muted; return muted; }
export const isMuted = () => muted;

function tone(freq, dur, { type = 'sine', gain = 0.12, slideTo = null, delay = 0 } = {}) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, { gain = 0.15, from = 1200, to = 300, delay = 0 } = {}) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buffer;
  const filter = ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.Q.value = 0.8;
  filter.frequency.setValueAtTime(from, t0);
  filter.frequency.exponentialRampToValueAtTime(Math.max(60, to), t0 + dur);
  const g = ctx.createGain(); g.gain.value = gain;
  src.connect(filter).connect(g).connect(ctx.destination);
  src.start(t0);
}

function startWaves() {
  if (!ctx) return;
  const len = ctx.sampleRate * 3;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) { const white = Math.random() * 2 - 1; last = (last + 0.02 * white) / 1.02; data[i] = last * 3.2; }
  const src = ctx.createBufferSource(); src.buffer = buffer; src.loop = true;
  const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 420;
  waveGain = ctx.createGain(); waveGain.gain.value = 0.035;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.09;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.018;
  lfo.connect(lfoGain).connect(waveGain.gain);
  src.connect(filter).connect(waveGain).connect(ctx.destination);
  src.start(); lfo.start();
}

export const sfx = {
  cast: () => noiseBurst(0.32, { gain: 0.10, from: 500, to: 2400 }),
  splash: (big = false) => { noiseBurst(big ? 0.5 : 0.28, { gain: big ? 0.22 : 0.13, from: 1600, to: 240 }); tone(big ? 180 : 260, 0.18, { gain: 0.06, slideTo: 90 }); },
  nibble: () => tone(620, 0.07, { type: 'triangle', gain: 0.05, slideTo: 480 }),
  bite: () => { tone(880, 0.1, { type: 'triangle', gain: 0.14 }); tone(1174, 0.16, { type: 'triangle', gain: 0.14, delay: 0.07 }); },
  hook: () => { tone(392, 0.12, { type: 'triangle', gain: 0.14, slideTo: 587 }); noiseBurst(0.16, { gain: 0.1, from: 900, to: 300 }); },
  reelClick: () => tone(1500 + Math.random() * 500, 0.03, { type: 'square', gain: 0.018 }),
  surge: () => tone(196, 0.3, { type: 'sawtooth', gain: 0.05, slideTo: 147 }),
  snap: () => { noiseBurst(0.12, { gain: 0.2, from: 3200, to: 800 }); tone(1200, 0.2, { gain: 0.08, slideTo: 200 }); },
  escape: () => tone(520, 0.35, { type: 'triangle', gain: 0.09, slideTo: 240 }),
  caught: (rarity = 0) => {
    const base = [523, 587, 659, 784, 880][Math.min(4, rarity)];
    [0, 4, 7, 12].forEach((semi, i) => tone(base * Math.pow(2, semi / 12), 0.34, { type: 'triangle', gain: 0.13, delay: i * 0.09 }));
    if (rarity >= 3) [16, 19, 24].forEach((semi, i) => tone(base * Math.pow(2, semi / 12), 0.5, { type: 'sine', gain: 0.1, delay: 0.38 + i * 0.1 }));
  },
  coin: () => { tone(1318, 0.09, { type: 'square', gain: 0.045 }); tone(1760, 0.22, { type: 'square', gain: 0.045, delay: 0.07 }); },
  buy: () => { tone(784, 0.1, { type: 'triangle', gain: 0.1 }); tone(1046, 0.18, { type: 'triangle', gain: 0.1, delay: 0.08 }); },
  quest: () => [659, 784, 988].forEach((f, i) => tone(f, 0.26, { type: 'triangle', gain: 0.11, delay: i * 0.1 })),
  denied: () => tone(220, 0.16, { type: 'triangle', gain: 0.08, slideTo: 185 }),
  ui: () => tone(740, 0.05, { type: 'triangle', gain: 0.05 }),
};
