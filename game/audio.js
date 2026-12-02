// audio.js — tiny WebAudio bleeps for Sunnybrook Garden (no audio files).
// Everything is guarded: headless Chrome and muted tabs must never throw.

let ctx = null;

function ac() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  } catch {
    return null;
  }
  return ctx;
}

function tone(freq, dur, type, vol, when = 0) {
  const c = ac();
  if (!c) return;
  try {
    const t0 = c.currentTime + when;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(vol || 0.08, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(c.destination);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
  } catch {
    // sound is decoration; never break the game
  }
}

function noise(dur, vol) {
  const c = ac();
  if (!c) return;
  try {
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    const g = c.createGain();
    src.buffer = buf;
    g.gain.value = vol || 0.06;
    src.connect(g).connect(c.destination);
    src.start();
  } catch {
    // ignore
  }
}

export const sfx = {
  plant() { tone(520, 0.12, 'triangle', 0.09); tone(780, 0.1, 'triangle', 0.06, 0.07); },
  water() { noise(0.35, 0.07); tone(300, 0.2, 'sine', 0.04); },
  harvest() { tone(660, 0.09, 'square', 0.05); tone(880, 0.14, 'square', 0.05, 0.08); },
  sell() { tone(880, 0.1, 'sine', 0.09); tone(1174, 0.18, 'sine', 0.09, 0.09); },
  buy() { tone(440, 0.08, 'sine', 0.07); tone(587, 0.12, 'sine', 0.07, 0.07); },
  weed() { tone(220, 0.15, 'sawtooth', 0.05); },
  error() { tone(140, 0.18, 'sawtooth', 0.06); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, 'triangle', 0.09, i * 0.13)); },
};
