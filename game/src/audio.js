// Tiny WebAudio sound effects, synthesized — no audio assets, no network.
// Every click answers with a sound as well as a visual reaction.
let ctx = null;
let muted = false;

function ac() {
  if (!ctx) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
    } catch {
      return null;
    }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function tone(freq, dur, type, vol, when = 0) {
  const c = ac();
  if (!c || muted) return;
  const t0 = c.currentTime + when;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export const sfx = {
  click() { tone(660, 0.07, 'triangle', 0.08); },
  pickup() { tone(523, 0.1, 'sine', 0.1); tone(784, 0.14, 'sine', 0.1, 0.08); },
  use() { tone(392, 0.12, 'triangle', 0.1); tone(587, 0.16, 'triangle', 0.1, 0.09); },
  error() { tone(160, 0.18, 'sawtooth', 0.05); },
  unlock() { tone(330, 0.1, 'triangle', 0.1); tone(494, 0.1, 'triangle', 0.1, 0.09); tone(659, 0.2, 'triangle', 0.1, 0.18); },
  win() {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.3, 'sine', 0.12, i * 0.13));
  },
  toggleMute() { muted = !muted; return muted; },
};
