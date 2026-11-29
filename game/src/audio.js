// Tumbleworks audio: tiny synthesized sound effects, no audio files.
// A single WebAudio context, created on the first user gesture, plays short
// oscillator blips: thuds on hard impacts, pops on spawns, booms on blasts.

let ctx = null;
let muted = false;

export function ensureAudio() {
  if (!ctx) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
    } catch (e) { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function setMuted(m) { muted = !!m; }
export function isMuted() { return muted; }

function blip(freq, dur, type, gain, slideTo) {
  if (muted) return;
  const c = ensureAudio();
  if (!c) return;
  const t = c.currentTime;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
  g.gain.setValueAtTime(gain || 0.12, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(g).connect(c.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

export function playThud(strength) {
  blip(90 + Math.random() * 30, 0.12, 'triangle', Math.min(0.2, 0.04 + strength * 0.004), 45);
}

export function playPop() {
  blip(520, 0.09, 'sine', 0.1, 880);
}

export function playBoom() {
  blip(140, 0.5, 'sawtooth', 0.22, 30);
  blip(70, 0.6, 'sine', 0.25, 28);
}

export function playClick() {
  blip(700, 0.05, 'square', 0.05, 700);
}

export function playChime() {
  blip(660, 0.15, 'sine', 0.12, 660);
  setTimeout(() => blip(990, 0.25, 'sine', 0.12, 990), 110);
}
