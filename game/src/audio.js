// audio.js — every sound Lantern Tide makes, synthesized with WebAudio.
// No audio files: a cast is filtered noise, a bite is a bright ding, the reel
// clicks like a ratchet, and a landed fish gets a small chime. The context is
// created lazily on the first input, as browsers require.

let ctx = null;
let master = null;
let muted = false;

/** Create (or resume) the audio context. Call from any user gesture. */
export function wakeAudio() {
  if (typeof window === 'undefined') return;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

export function isMuted() {
  return muted;
}

/** One oscillator note with a soft attack and a natural decay. */
function tone(freq, { type = 'sine', at = 0, dur = 0.25, gain = 0.2, slideTo = null } = {}) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + at;
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  env.gain.setValueAtTime(0, t0);
  env.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(env).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

/** A burst of shaped noise: splashes, whooshes, the snap of a broken line. */
function noise({ at = 0, dur = 0.3, gain = 0.25, from = 1200, to = 300, q = 0.8 } = {}) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + at;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.value = q;
  filter.frequency.setValueAtTime(from, t0);
  filter.frequency.exponentialRampToValueAtTime(Math.max(40, to), t0 + dur);
  const env = ctx.createGain();
  env.gain.setValueAtTime(gain, t0);
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(env).connect(master);
  src.start(t0);
}

/** The lure leaves the rod: a rising whoosh. */
export function castWhoosh(power) {
  noise({ dur: 0.34 + power * 0.2, gain: 0.16 + power * 0.12, from: 500, to: 2400, q: 1.6 });
}

/** The lure lands: a soft plip and a spray of droplets. */
export function splash(big = false) {
  noise({ dur: big ? 0.55 : 0.3, gain: big ? 0.4 : 0.22, from: 1800, to: 420, q: 0.6 });
  tone(big ? 210 : 330, { type: 'sine', dur: 0.22, gain: 0.12, slideTo: 90 });
}

/** A nibble: the faintest tick, so the player leans in. */
export function nibbleTick() {
  tone(980, { type: 'triangle', dur: 0.07, gain: 0.05 });
}

/** The bite: a bright ding that cannot be missed. */
export function biteDing() {
  tone(1568, { type: 'sine', dur: 0.5, gain: 0.28 });
  tone(2093, { type: 'sine', at: 0.07, dur: 0.45, gain: 0.2 });
  noise({ dur: 0.18, gain: 0.14, from: 2200, to: 700 });
}

/** One ratchet click of the reel while line is coming in. */
export function reelClick(tension) {
  tone(620 + tension * 700, { type: 'square', dur: 0.03, gain: 0.045 });
}

/** The line gives up: a snap and a falling whistle. */
export function lineSnap() {
  noise({ dur: 0.12, gain: 0.35, from: 3400, to: 900, q: 2.5 });
  tone(1400, { type: 'sawtooth', dur: 0.4, gain: 0.06, slideTo: 220 });
}

/** A fish lands: a rising chime, richer for rarer fish. */
export function catchChime(rarity) {
  const base = rarity === 'legendary' ? 523 : rarity === 'rare' ? 587 : 659;
  const notes = [1, 1.25, 1.5, 2];
  notes.forEach((mult, i) => {
    tone(base * mult, { type: 'triangle', at: i * 0.09, dur: 0.55, gain: 0.2 });
  });
  if (rarity === 'rare' || rarity === 'legendary') {
    tone(base * 3, { type: 'sine', at: 0.38, dur: 0.8, gain: 0.14 });
  }
  splash(true);
}

/** Coins change hands in the shop. */
export function coinClink() {
  tone(1976, { type: 'square', dur: 0.09, gain: 0.07 });
  tone(2637, { type: 'square', at: 0.06, dur: 0.16, gain: 0.07 });
}

/** A refused purchase: one low, flat note. */
export function deniedBuzz() {
  tone(164, { type: 'sawtooth', dur: 0.22, gain: 0.08 });
}
