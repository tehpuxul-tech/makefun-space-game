// Tiny WebAudio synth: no audio files, everything is an oscillator blip.
// Sounds are best-effort — a missing AudioContext never breaks the game.
let ctx = null;
let muted = false;

function ac() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    return ctx;
  } catch {
    return null;
  }
}

function blip(freq, dur, type, gain, slideTo) {
  if (muted) return;
  const c = ac();
  if (!c) return;
  try {
    if (c.state === 'suspended') void c.resume();
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, c.currentTime);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
    g.gain.setValueAtTime(gain, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
    o.connect(g).connect(c.destination);
    o.start();
    o.stop(c.currentTime + dur);
  } catch {
    // Audio is decoration; ignore failures.
  }
}

export const sfx = {
  thrust() { blip(90, 0.12, 'sawtooth', 0.03, 70); },
  survey() { blip(660, 0.18, 'sine', 0.06, 990); },
  cache() { blip(520, 0.1, 'triangle', 0.05, 780); },
  hit() { blip(140, 0.25, 'square', 0.07, 60); },
  dock() { blip(440, 0.3, 'sine', 0.05, 660); },
  win() { blip(523, 0.15, 'sine', 0.06); setTimeout(() => blip(659, 0.15, 'sine', 0.06), 140); setTimeout(() => blip(784, 0.35, 'sine', 0.06), 280); },
  over() { blip(220, 0.5, 'sawtooth', 0.05, 55); },
  click() { blip(880, 0.05, 'sine', 0.03); },
  toggleMute() { muted = !muted; return muted; },
};
