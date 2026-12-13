// audio.js — every sound is synthesized with WebAudio. No files, no network.
// Cast whoosh, splash, bite plip, reel clicks, line creak, catch chime, coins.

let ctx = null;
let master = null;
let muted = false;

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.5;
}

export function isMuted() { return muted; }

// Browsers want a user gesture first; call this from any input handler.
export function wakeAudio() {
  // Only touch AudioContext after a real user gesture, else Chrome warns.
  if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
  if (ctx) { if (ctx.state === "suspended") ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
}

function tone({ freq = 440, end = null, type = "sine", dur = 0.15, gain = 0.2, delay = 0 }) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (end) osc.frequency.exponentialRampToValueAtTime(Math.max(30, end), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

function noise({ dur = 0.25, gain = 0.15, low = 400, high = 2400, delay = 0 }) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buffer;
  const filter = ctx.createBiquadFilter(); filter.type = "bandpass";
  filter.frequency.setValueAtTime(low, t0);
  filter.frequency.exponentialRampToValueAtTime(high, t0 + dur);
  const g = ctx.createGain(); g.gain.value = gain;
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
}

export const sounds = {
  castWhoosh() { noise({ dur: 0.35, gain: 0.12, low: 500, high: 2600 }); },
  splash(big = false) {
    noise({ dur: big ? 0.5 : 0.28, gain: big ? 0.3 : 0.16, low: 900, high: 300 });
    tone({ freq: 220, end: 90, type: "sine", dur: 0.22, gain: 0.1 });
  },
  plip() { tone({ freq: 880, end: 520, dur: 0.12, gain: 0.18 }); },
  bite() {
    tone({ freq: 1175, end: 880, dur: 0.1, gain: 0.22 });
    tone({ freq: 1175, end: 880, dur: 0.1, gain: 0.18, delay: 0.12 });
  },
  hookSet() { tone({ freq: 320, end: 640, type: "triangle", dur: 0.14, gain: 0.22 }); },
  reelClick() { tone({ freq: 1900, dur: 0.03, type: "square", gain: 0.035 }); },
  creak() { tone({ freq: 140, end: 210, type: "sawtooth", dur: 0.18, gain: 0.05 }); },
  snap() {
    noise({ dur: 0.12, gain: 0.3, low: 3000, high: 500 });
    tone({ freq: 1500, end: 300, dur: 0.16, gain: 0.14 });
  },
  escape() { tone({ freq: 520, end: 260, type: "triangle", dur: 0.3, gain: 0.14 }); },
  catchChime(legendary = false) {
    const notes = legendary ? [523, 659, 784, 1047, 1319] : [523, 659, 784];
    notes.forEach((f, i) => tone({ freq: f, type: "triangle", dur: 0.32, gain: 0.16, delay: i * 0.09 }));
  },
  coinTick(i = 0) { tone({ freq: 1560 + (i % 4) * 120, dur: 0.06, gain: 0.07 }); },
  buy() { tone({ freq: 784, dur: 0.1, type: "triangle", gain: 0.16 }); tone({ freq: 1047, dur: 0.16, type: "triangle", gain: 0.16, delay: 0.08 }); },
  denied() { tone({ freq: 196, end: 147, type: "square", dur: 0.16, gain: 0.08 }); },
  dawnBird() {
    tone({ freq: 2400, end: 3200, dur: 0.09, gain: 0.045 });
    tone({ freq: 2800, end: 2100, dur: 0.11, gain: 0.04, delay: 0.13 });
  },
  pageTurn() { noise({ dur: 0.18, gain: 0.06, low: 1200, high: 3400 }); },
};
